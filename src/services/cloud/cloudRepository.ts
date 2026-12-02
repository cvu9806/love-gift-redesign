import {
  BespokeRequestRecord,
  GiftReaction,
  GiftRecord,
  OrderRecord,
  StoryScene,
} from '../../types/gift';
import { hashPasscode } from '../../lib/passcode';
import { markOwned } from '../../lib/ownership';
import { MEDIA_BUCKET, ensureUserId, getSupabase } from './client';
import {
  UUID_RE,
  giftToInsertRow,
  giftToUpdateRow,
  rowToGift,
  rowToOrder,
  rowToReaction,
  sceneToRow,
} from './mappers';

const GIFT_SELECT = '*, story_scenes(*), gift_reactions(*)';

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
};

function isLocalMedia(url: string): boolean {
  return url.startsWith('data:') || url.startsWith('blob:');
}

/** Tải một tệp cục bộ (data:/blob:) lên kho và trả về link công khai. */
async function uploadLocalMedia(userId: string, giftId: string, key: string, url: string) {
  const blob = await (await fetch(url)).blob();
  const type = blob.type.split(';')[0];
  const ext = EXT_BY_MIME[type] ?? 'bin';
  const path = `${userId}/${giftId}/${key}.${ext}`;
  const sb = getSupabase();
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: type || undefined,
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) throw new Error(`UPLOAD_FAILED:${error.message}`);
  const { data } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { publicUrl: data.publicUrl, path };
}

/** Chạy tối đa `limit` việc cùng lúc, giữ nguyên thứ tự kết quả. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

async function currentUserIdIfAny(): Promise<string | null> {
  const { data } = await getSupabase().auth.getSession();
  return data.session?.user?.id ?? null;
}

export const cloudRepository = {
  async listGifts(): Promise<GiftRecord[]> {
    const uid = await ensureUserId();
    const { data, error } = await getSupabase()
      .from('gifts')
      .select(GIFT_SELECT)
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => rowToGift(r, { isOwner: true }));
  },

  async getBySlug(slug: string): Promise<GiftRecord | null> {
    const sb = getSupabase();
    // Chủ quà (đã có phiên) đọc thẳng bảng: thấy cả bản nháp.
    const uid = await currentUserIdIfAny();
    if (uid) {
      const { data } = await sb.from('gifts').select(GIFT_SELECT).eq('slug', slug).eq('user_id', uid).maybeSingle();
      if (data) return rowToGift(data, { isOwner: true });
    }
    // Người nhận: chỉ qua hàm công khai, chỉ thấy quà đã xuất bản.
    const { data, error } = await sb.rpc('get_gift_public', { p_slug: slug });
    if (error || !data) return null;
    return rowToGift(data, { isOwner: false });
  },

  /** Đọc lại quà của chính mình theo id (sau khi thanh toán xong, link có thể đã đổi). */
  async getOwnedById(id: string): Promise<GiftRecord | null> {
    const { data } = await getSupabase().from('gifts').select(GIFT_SELECT).eq('id', id).maybeSingle();
    return data ? rowToGift(data, { isOwner: true }) : null;
  },

  async saveGift(gift: GiftRecord): Promise<GiftRecord> {
    const uid = await ensureUserId();
    const sb = getSupabase();
    const id = UUID_RE.test(gift.id) ? gift.id : crypto.randomUUID();

    // 1. Đưa ảnh/video/âm thanh lên kho
    const uploaded = await mapLimit(gift.scenes, 3, async (scene, i) => {
      if (!isLocalMedia(scene.mediaUrl)) return { scene, path: null as string | null };
      const { publicUrl, path } = await uploadLocalMedia(uid, id, `scene-${scene.id || i}`, scene.mediaUrl);
      return { scene: { ...scene, mediaUrl: publicUrl }, path };
    });

    let voiceLetterUrl = gift.voiceLetterUrl;
    if (voiceLetterUrl && isLocalMedia(voiceLetterUrl)) {
      voiceLetterUrl = (await uploadLocalMedia(uid, id, 'voice-letter', voiceLetterUrl)).publicUrl;
    }

    const passcodeHash = gift.passcode?.trim()
      ? await hashPasscode(id, gift.passcode)
      : (gift.passcodeHash ?? null);

    const toSave: GiftRecord = { ...gift, id, voiceLetterUrl, scenes: uploaded.map((u) => u.scene) };

    // 2. Ghi quà: sửa nếu đã có, ngược lại tạo mới. (Không dùng upsert vì cột
    //    id/user_id/slug không được phép sửa.)
    const updateRow = giftToUpdateRow(toSave, passcodeHash);
    const { data: updated, error: updErr } = await sb.from('gifts').update(updateRow).eq('id', id).select('id');
    if (updErr) throw updErr;
    if (!updated || updated.length === 0) {
      const { error: insErr } = await sb.from('gifts').insert(giftToInsertRow(toSave, uid, passcodeHash));
      if (insErr) throw insErr;
    }
    markOwned(id);

    // 3. Thay các cảnh của chủ quà (không đụng cảnh người khác góp vào)
    const { error: delErr } = await sb.from('story_scenes').delete().eq('gift_id', id).is('contributor_name', null);
    if (delErr) throw delErr;
    const rows = uploaded.map((u, i) =>
      sceneToRow({ ...u.scene, sortOrder: i }, id, u.scene.mediaUrl, u.path)
    );
    if (rows.length > 0) {
      const { error: sceneErr } = await sb.from('story_scenes').insert(rows);
      if (sceneErr) throw sceneErr;
    }

    const fresh = await cloudRepository.getBySlug(gift.slug);
    return fresh ?? { ...toSave, passcode: undefined, passcodeHash: passcodeHash ?? undefined, isOwner: true };
  },

  /** Gửi thử miễn phí: máy chủ kiểm giới hạn (số ảnh, dung lượng video) rồi đặt hạn. */
  async publishFreeShare(giftId: string): Promise<{ expiresAt: string }> {
    const { data, error } = await getSupabase().rpc('publish_free_share', { p_gift_id: giftId });
    if (error) throw new Error(error.message);
    return { expiresAt: (data as { expires_at: string }).expires_at };
  },

  async addReaction(
    giftId: string,
    reaction: Omit<GiftReaction, 'id' | 'createdAt'>,
    current?: GiftRecord
  ): Promise<GiftRecord | null> {
    const { data, error } = await getSupabase()
      .from('gift_reactions')
      .insert({
        gift_id: giftId,
        sender_label: reaction.senderLabel,
        emotion_emoji: reaction.emotionEmoji,
        message: reaction.message,
        voice_reply_url: reaction.voiceReplyUrl ?? null,
      })
      .select()
      .single();
    if (error || !data) return null;
    if (!current) return null;
    return { ...current, reactions: [rowToReaction(data), ...current.reactions] };
  },

  /** Người thân góp thêm một cảnh vào quà chung. */
  async appendSceneToGift(
    slug: string,
    scene: Omit<StoryScene, 'id' | 'sortOrder'>
  ): Promise<GiftRecord | null> {
    const gift = await cloudRepository.getBySlug(slug);
    if (!gift) return null;
    const uid = await ensureUserId();
    let mediaUrl = scene.mediaUrl;
    let path: string | null = null;
    if (isLocalMedia(mediaUrl)) {
      const up = await uploadLocalMedia(uid, gift.id, `contrib-${Date.now()}`, mediaUrl);
      mediaUrl = up.publicUrl;
      path = up.path;
    }
    const { error } = await getSupabase()
      .from('story_scenes')
      .insert(
        sceneToRow({ ...scene, id: '', sortOrder: gift.scenes.length, mediaUrl }, gift.id, mediaUrl, path)
      );
    if (error) throw error;
    return cloudRepository.getBySlug(slug);
  },

  async listOrders(): Promise<OrderRecord[]> {
    const uid = await ensureUserId();
    const { data, error } = await getSupabase()
      .from('orders')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(rowToOrder);
  },

  async createBespokeRequest(
    input: Omit<BespokeRequestRecord, 'id' | 'status' | 'createdAt'>
  ): Promise<BespokeRequestRecord> {
    const { error } = await getSupabase().from('bespoke_requests').insert({
      locale: input.locale,
      customer_name: input.customerName,
      contact_info: input.contactInfo,
      occasion: input.occasion,
      target_date: input.targetDate,
      budget_tier: input.budgetTier,
      currency: input.currency,
      story_brief: input.storyBrief,
    });
    if (error) throw error;
    return { ...input, id: `bsp-${Date.now()}`, status: 'new', createdAt: new Date().toISOString() };
  },
};
