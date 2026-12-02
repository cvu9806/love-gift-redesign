import {
  GiftReaction,
  GiftRecord,
  GiftStatus,
  OrderRecord,
  PlanTierId,
  StoryScene,
} from '../../types/gift';

// Ánh xạ giữa hàng trong Postgres (snake_case) và GiftRecord của giao diện.
// Tách riêng, thuần hàm, để kiểm thử được mà không cần Supabase thật.

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function rowToScene(r: Row): StoryScene {
  return {
    id: String(r.id),
    sortOrder: Number(r.sort_order ?? 0),
    mediaType: r.media_type === 'video' ? 'video' : 'image',
    mediaUrl: String(r.media_url ?? ''),
    layoutStyle: r.layout_style ?? 'ken_burns',
    chapterTitle: r.chapter_title ?? '',
    caption: r.caption ?? '',
    dateLabel: r.date_label ?? '',
    sizeBytes: r.size_bytes != null ? Number(r.size_bytes) : undefined,
    isSecretScratch: Boolean(r.is_secret_scratch),
    contributorName: r.contributor_name ?? undefined,
    locationName: r.location_name ?? undefined,
    lat: r.lat ?? undefined,
    lng: r.lng ?? undefined,
  };
}

export function rowToReaction(r: Row): GiftReaction {
  return {
    id: String(r.id),
    senderLabel: r.sender_label ?? '',
    emotionEmoji: r.emotion_emoji ?? '❤️',
    message: r.message ?? '',
    voiceReplyUrl: r.voice_reply_url ?? undefined,
    createdAt: r.created_at,
  };
}

function toStatus(s: string): GiftStatus {
  if (s === 'published' || s === 'draft') return s;
  return 'expired';
}

export function rowToGift(row: Row, opts: { isOwner: boolean }): GiftRecord {
  const scenes: StoryScene[] = (row.story_scenes ?? [])
    .map(rowToScene)
    .sort((a: StoryScene, b: StoryScene) => a.sortOrder - b.sortOrder);
  const reactions: GiftReaction[] = (row.gift_reactions ?? [])
    .map(rowToReaction)
    .sort((a: GiftReaction, b: GiftReaction) => b.createdAt.localeCompare(a.createdAt));
  const whisper: string[] = Array.isArray(row.whisper_lines) ? row.whisper_lines : [];

  return {
    id: String(row.id),
    slug: String(row.slug),
    locale: row.locale === 'en' ? 'en' : 'vi',
    themeId: row.theme_id,
    planTier: (row.plan_tier ?? 'free_draft') as PlanTierId,
    title: row.title ?? '',
    recipientName: row.recipient_name ?? '',
    senderName: row.sender_name ?? '',
    openingQuote: row.opening_quote ?? '',
    letterContent: row.letter_content ?? '',
    passcodeHash: row.passcode_hash ?? undefined,
    unlockAt: row.unlock_at ?? undefined,
    voiceLetterUrl: row.voice_letter_url ?? undefined,
    allowGroupContributions: Boolean(row.allow_group_contributions),
    openingRitual: row.opening_ritual ?? undefined,
    ambientEffect: row.ambient_effect ?? undefined,
    whisperLines: whisper.length > 0 ? whisper : undefined,
    giftVoucher: row.gift_voucher ?? undefined,
    starMapConfig: row.star_map_config ?? undefined,
    partnerBrandName: row.partner_brand_name ?? undefined,
    musicTrackId: row.music_track_id ?? '',
    addons: Array.isArray(row.addons) ? row.addons : [],
    scenes,
    status: toStatus(row.status),
    isPaid: Boolean(row.is_paid),
    viewCount: Number(row.view_count ?? 0),
    storageBytes: Number(row.storage_bytes ?? 0),
    createdAt: row.created_at,
    publishedAt: row.published_at ?? undefined,
    expiresAt: row.expires_at ?? undefined,
    graceUntil: row.grace_until ?? undefined,
    reactions,
    isOwner: opts.isOwner,
  };
}

/** Cột client được phép ghi khi CẬP NHẬT. Phải khớp GRANT UPDATE trong 002_commerce.sql. */
export function giftToUpdateRow(g: GiftRecord, passcodeHash: string | null): Row {
  return {
    locale: g.locale,
    theme_id: g.themeId,
    title: g.title,
    recipient_name: g.recipientName,
    sender_name: g.senderName,
    opening_quote: g.openingQuote,
    letter_content: g.letterContent,
    passcode_hash: passcodeHash,
    unlock_at: g.unlockAt ?? null,
    voice_letter_url: g.voiceLetterUrl ?? null,
    allow_group_contributions: g.allowGroupContributions ?? false,
    opening_ritual: g.openingRitual ?? 'wax_bloom',
    ambient_effect: g.ambientEffect ?? 'petals',
    whisper_lines: g.whisperLines ?? [],
    gift_voucher: g.giftVoucher ?? null,
    star_map_config: g.starMapConfig ?? null,
    partner_brand_name: g.partnerBrandName ?? null,
    music_track_id: g.musicTrackId || 'moonlight_rose',
    storage_bytes: g.storageBytes,
  };
}

/** Khi TẠO MỚI: thêm id, user_id, slug (chỉ ghi được lúc insert). */
export function giftToInsertRow(g: GiftRecord, userId: string, passcodeHash: string | null): Row {
  return { id: g.id, user_id: userId, slug: g.slug, ...giftToUpdateRow(g, passcodeHash) };
}

export function sceneToRow(s: StoryScene, giftId: string, mediaUrl: string, objectKey: string | null): Row {
  return {
    gift_id: giftId,
    sort_order: s.sortOrder,
    media_type: s.mediaType,
    r2_object_key: objectKey,
    media_url: mediaUrl,
    layout_style: s.layoutStyle,
    chapter_title: s.chapterTitle,
    caption: s.caption,
    date_label: s.dateLabel,
    size_bytes: s.sizeBytes ?? 0,
    is_secret_scratch: s.isSecretScratch ?? false,
    contributor_name: s.contributorName ?? null,
    location_name: s.locationName ?? null,
    lat: s.lat ?? null,
    lng: s.lng ?? null,
  };
}

export function rowToOrder(r: Row): OrderRecord {
  const isUsd = r.currency === 'USD';
  return {
    id: String(r.id),
    giftId: String(r.gift_id),
    orderCode: String(r.order_code),
    orderType: r.order_type === 'extend' ? 'extend' : 'unlock',
    planTier: r.plan_tier,
    addons: Array.isArray(r.addons) ? r.addons : [],
    durationDays: Number(r.duration_days ?? 0),
    currency: isUsd ? 'USD' : 'VND',
    amount: isUsd ? Number(r.amount_minor) / 100 : Number(r.amount_minor),
    provider: r.provider,
    status: r.status === 'paid' ? 'paid' : 'pending',
    createdAt: r.created_at,
    paidAt: r.paid_at ?? undefined,
  };
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
