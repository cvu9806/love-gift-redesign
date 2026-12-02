// @vitest-environment node
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ADDON_PRICING,
  FREE_SHARE_DAYS,
  PLAN_PRICING,
  computeAmountMinor,
  computeExpiry,
  mergeAddons,
} from '../supabase/functions/_shared/pricing';
import {
  canonicalQuery,
  safeEqual,
  signPayosData,
  verifyPayosWebhook,
} from '../supabase/functions/_shared/payos';
import { giftToInsertRow, giftToUpdateRow, rowToGift } from '../src/services/cloud/mappers';
import { hashPasscode, verifyPasscode } from '../src/lib/passcode';
import { GiftRecord } from '../src/types/gift';

describe('Giá: máy chủ tự tính, không tin client', () => {
  it('tính đúng gói + add-on, bỏ qua add-on lạ và trùng', () => {
    expect(computeAmountMinor({ plan: 'memory_1y', addons: [], currency: 'VND', isExtension: false })).toBe(99000);
    expect(
      computeAmountMinor({
        plan: 'memory_1y',
        addons: ['vanity_url', 'vanity_url', 'hack_me', 'passcode_lock'],
        currency: 'VND',
        isExtension: false,
      })
    ).toBe(99000 + ADDON_PRICING.vanity_url.vnd + ADDON_PRICING.passcode_lock.vnd);
    expect(computeAmountMinor({ plan: 'memory_1y', addons: ['vanity_url'], currency: 'USD', isExtension: false })).toBe(
      999 + 299
    );
  });

  it('gói Trọn đời đã gồm sẵn add-on nên không thu thêm', () => {
    expect(
      computeAmountMinor({
        plan: 'lifetime',
        addons: ['vanity_url', 'passcode_lock', 'voice_note'],
        currency: 'VND',
        isExtension: false,
      })
    ).toBe(PLAN_PRICING.lifetime.vnd);
  });

  it('gia hạn dùng giá gia hạn và bỏ qua add-on', () => {
    expect(
      computeAmountMinor({ plan: 'memory_1y', addons: ['vanity_url'], currency: 'VND', isExtension: true })
    ).toBe(49000);
    expect(computeAmountMinor({ plan: 'lifetime', addons: [], currency: 'VND', isExtension: true })).toBe(0);
  });

  it('gửi thử miễn phí có hạn ngắn hơn mọi gói trả tiền', () => {
    for (const p of Object.values(PLAN_PRICING)) expect(FREE_SHARE_DAYS).toBeLessThan(p.days);
  });

  it('gia hạn cộng dồn vào hạn còn lại; mua mới tính từ bây giờ', () => {
    const day = 86_400_000;
    const now = Date.parse('2026-12-01T00:00:00Z');
    const stillValid = now + 10 * day;
    const extended = computeExpiry({ nowMs: now, currentExpiresAtMs: stillValid, days: 365, isExtension: true });
    expect(Date.parse(extended.expiresAt)).toBe(stillValid + 365 * day);

    const lapsed = computeExpiry({ nowMs: now, currentExpiresAtMs: now - day, days: 30, isExtension: true });
    expect(Date.parse(lapsed.expiresAt)).toBe(now + 30 * day);

    const fresh = computeExpiry({ nowMs: now, currentExpiresAtMs: stillValid, days: 30, isExtension: false });
    expect(Date.parse(fresh.expiresAt)).toBe(now + 30 * day);
    expect(Date.parse(fresh.graceUntil) - Date.parse(fresh.expiresAt)).toBe(7 * day);
  });

  it('gộp add-on: giữ cái đã có, thêm cái vừa mua và cái gói tặng', () => {
    expect(mergeAddons(['voice_note'], ['vanity_url', 'bad'], 'memory_1y').sort()).toEqual(['vanity_url', 'voice_note']);
    expect(mergeAddons([], [], 'lifetime').sort()).toEqual(['passcode_lock', 'vanity_url', 'voice_note']);
  });
});

describe('Chữ ký payOS', () => {
  const key = 'checksum-key-for-test';

  it('sắp xếp khoá theo chữ cái và coi null là rỗng', () => {
    expect(canonicalQuery({ b: 2, a: 1, c: null, d: undefined })).toBe('a=1&b=2&c=&d=');
  });

  it('khớp HMAC-SHA256 hex chuẩn (đối chiếu với thư viện crypto của Node)', async () => {
    const data = { orderCode: 123, amount: 99000, description: 'LOVEGIFT', cancelUrl: 'https://x/y', returnUrl: 'https://x/z' };
    const expected = createHmac('sha256', key)
      .update('amount=99000&cancelUrl=https://x/y&description=LOVEGIFT&orderCode=123&returnUrl=https://x/z')
      .digest('hex');
    expect(await signPayosData(data, key)).toBe(expected);
  });

  it('webhook đúng chữ ký thì qua, sửa số tiền hoặc sai khoá thì bị chặn', async () => {
    const data = { orderCode: 1700000000001, amount: 99000, description: 'LOVEGIFT', code: '00', counterAccountName: null };
    const signature = await signPayosData(data, key);
    expect(await verifyPayosWebhook({ data, signature }, key)).toBe(true);
    expect(await verifyPayosWebhook({ data: { ...data, amount: 1000 }, signature }, key)).toBe(false);
    expect(await verifyPayosWebhook({ data, signature }, 'other-key')).toBe(false);
    expect(await verifyPayosWebhook({ data }, key)).toBe(false);
    expect(await verifyPayosWebhook({ data, signature: signature.toUpperCase() }, key)).toBe(true);
  });

  it('safeEqual', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('Ánh xạ DB và quyền ghi cột', () => {
  const sql = readFileSync(new URL('../supabase/migrations/002_commerce.sql', import.meta.url), 'utf8');
  const cols = (kind: 'insert' | 'update') => {
    const m = sql.match(new RegExp(`grant ${kind} \\(([^)]+)\\) on public\\.gifts`, 'i'));
    expect(m, `thiếu GRANT ${kind} trong migration`).toBeTruthy();
    return m![1].split(',').map((c) => c.trim()).filter(Boolean).sort();
  };

  const gift: GiftRecord = {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'minh-lan-abcd',
    locale: 'vi',
    themeId: 'love',
    planTier: 'free_draft',
    title: 'T',
    recipientName: 'Lan',
    senderName: 'Minh',
    openingQuote: '',
    letterContent: 'x',
    musicTrackId: 'm',
    addons: [],
    scenes: [],
    status: 'draft',
    isPaid: false,
    viewCount: 0,
    storageBytes: 0,
    createdAt: new Date().toISOString(),
    reactions: [],
  };

  it('cột client gửi lên khi sửa quà đúng bằng danh sách GRANT UPDATE', () => {
    expect(Object.keys(giftToUpdateRow(gift, null)).sort()).toEqual(cols('update'));
  });

  it('cột khi tạo mới đúng bằng GRANT INSERT', () => {
    expect(Object.keys(giftToInsertRow(gift, 'user-1', null)).sort()).toEqual(cols('insert'));
  });

  it('client KHÔNG BAO GIỜ ghi được cột thanh toán/trạng thái', () => {
    const forbidden = ['is_paid', 'status', 'plan_tier', 'expires_at', 'grace_until', 'published_at', 'view_count', 'addons'];
    for (const kind of ['insert', 'update'] as const) {
      for (const f of forbidden) expect(cols(kind)).not.toContain(f);
    }
    for (const f of forbidden) expect(Object.keys(giftToInsertRow(gift, 'u', null))).not.toContain(f);
  });

  it('rowToGift đọc quà trả về từ hàm công khai (cảnh, phản hồi) và đánh dấu người nhận', () => {
    const g = rowToGift(
      {
        id: gift.id,
        slug: gift.slug,
        locale: 'vi',
        theme_id: 'love',
        plan_tier: 'memory_1y',
        title: 'T',
        recipient_name: 'Lan',
        sender_name: 'Minh',
        letter_content: 'x',
        status: 'published',
        is_paid: true,
        passcode_hash: 'abc',
        created_at: '2026-12-01T00:00:00Z',
        story_scenes: [
          { id: 'b', sort_order: 1, media_type: 'image', media_url: 'u2' },
          { id: 'a', sort_order: 0, media_type: 'video', media_url: 'u1', size_bytes: '5' },
        ],
        gift_reactions: [
          { id: 'r1', sender_label: 'L', message: 'm', created_at: '2026-12-01T00:00:00Z' },
          { id: 'r2', sender_label: 'L', message: 'n', created_at: '2026-12-02T00:00:00Z' },
        ],
      },
      { isOwner: false }
    );
    expect(g.scenes.map((s) => s.id)).toEqual(['a', 'b']);
    expect(g.scenes[0].sizeBytes).toBe(5);
    expect(g.reactions.map((r) => r.id)).toEqual(['r2', 'r1']);
    expect(g.isOwner).toBe(false);
    expect(g.passcodeHash).toBe('abc');
    expect(g.isPaid).toBe(true);
  });
});

describe('Khóa mật mã', () => {
  it('băm không phân biệt hoa thường và khoảng trắng, muối bằng id quà', async () => {
    expect(await hashPasscode('g1', ' Mai ')).toBe(await hashPasscode('g1', 'mai'));
    expect(await hashPasscode('g1', 'mai')).not.toBe(await hashPasscode('g2', 'mai'));
  });

  it('xác minh bằng băm, và vẫn chạy với mã gốc ở chế độ thử', async () => {
    const hash = await hashPasscode('g1', '2026');
    expect(await verifyPasscode({ id: 'g1', passcodeHash: hash }, '2026')).toBe(true);
    expect(await verifyPasscode({ id: 'g1', passcodeHash: hash }, '2027')).toBe(false);
    expect(await verifyPasscode({ id: 'g1', passcode: 'Hà Nội' }, ' hà nội ')).toBe(true);
    expect(await verifyPasscode({ id: 'g1' }, 'bất kỳ')).toBe(true);
  });
});
