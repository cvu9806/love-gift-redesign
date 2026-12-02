import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLANS, calculateCheckoutTotal } from '../src/config/plans';
import { PLAN_PRICING } from '../supabase/functions/_shared/pricing';
import { giftRepository, isGiftExpired } from '../src/services/giftRepository';
import { isOwnedLocally } from '../src/lib/ownership';
import { track } from '../src/lib/analytics';
import { GiftRecord } from '../src/types/gift';

function draft(over: Partial<GiftRecord> = {}): GiftRecord {
  return {
    id: `t-${Math.random().toString(36).slice(2, 8)}`,
    slug: `t-${Math.random().toString(36).slice(2, 8)}`,
    locale: 'vi',
    themeId: 'love',
    planTier: 'free_draft',
    title: 'Quà thử',
    recipientName: 'Lan',
    senderName: 'Minh',
    openingQuote: '',
    letterContent: 'Gửi Lan',
    musicTrackId: 'moonlight_rose',
    addons: [],
    scenes: [],
    status: 'draft',
    isPaid: false,
    viewCount: 0,
    storageBytes: 0,
    createdAt: new Date().toISOString(),
    reactions: [],
    ...over,
  };
}

describe('Bảng giá trên giao diện khớp nguồn giá của máy chủ', () => {
  it('mọi gói trả tiền lấy số từ pricing.ts', () => {
    expect(PLANS.moment_30d.priceVnd).toBe(PLAN_PRICING.moment_30d.vnd);
    expect(PLANS.memory_1y.priceVnd).toBe(PLAN_PRICING.memory_1y.vnd);
    expect(PLANS.lifetime.priceVnd).toBe(PLAN_PRICING.lifetime.vnd);
    expect(PLANS.lifetime.priceUsd).toBe(PLAN_PRICING.lifetime.usdCents / 100);
  });

  it('tổng thanh toán trên màn hình bằng số máy chủ sẽ thu', () => {
    expect(calculateCheckoutTotal('memory_1y', ['vanity_url'], 'VND')).toBe(99000 + 29000);
    expect(calculateCheckoutTotal('lifetime', ['vanity_url'], 'USD')).toBe(19.99);
    expect(calculateCheckoutTotal('free_draft', [], 'VND')).toBe(0);
  });
});

describe('Phễu bán hàng ở chế độ thử', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('người tạo quà là chủ; quà mẫu thì không', async () => {
    const mine = await giftRepository.saveGift(draft());
    expect(mine.isOwner).toBe(true);
    expect(isOwnedLocally(mine.id)).toBe(true);
    const loaded = await giftRepository.getBySlug(mine.slug);
    expect(loaded?.isOwner).toBe(true);

    const demos = await giftRepository.listGifts(true);
    const demo = demos.find((g) => g.isDemo);
    expect(demo).toBeTruthy();
    expect((await giftRepository.getBySlug(demo!.slug))?.isOwner).toBe(false);
  });

  it('bản nháp chưa gửi thì chưa có hạn', async () => {
    const g = await giftRepository.saveGift(draft());
    expect(g.expiresAt).toBeUndefined();
    expect(isGiftExpired(g)).toBe(false);
  });

  it('gửi thử miễn phí: xuất bản, hết hạn sau 3 ngày, rồi phải trả tiền để mở lại', async () => {
    const g = await giftRepository.saveGift(draft());
    const shared = await giftRepository.publishFreeShare(g);
    expect(shared.status).toBe('published');
    expect(shared.isPaid).toBe(false);
    expect(isGiftExpired(shared)).toBe(false);

    vi.setSystemTime(Date.now() + (PLANS.free_draft.durationDays + 1) * 86_400_000);
    expect(isGiftExpired(shared)).toBe(true);

    const { gift: unlocked } = await giftRepository.unlockOrExtendGift({
      giftId: g.id,
      planTier: 'memory_1y',
      addons: [],
      currency: 'VND',
      provider: 'sandbox',
    });
    expect(unlocked.isPaid).toBe(true);
    expect(isGiftExpired(unlocked)).toBe(false);
    const orders = await giftRepository.listOrders();
    expect(orders.find((o) => o.giftId === g.id)?.amount).toBe(99000);
  });

  it('bản gửi thử vượt giới hạn ảnh bị từ chối', async () => {
    const scenes = Array.from({ length: 12 }, (_, i) => ({
      id: `s${i}`,
      sortOrder: i,
      mediaType: 'image' as const,
      mediaUrl: 'data:image/png;base64,AA==',
      layoutStyle: 'ken_burns' as const,
      chapterTitle: '',
      caption: '',
      dateLabel: '',
    }));
    const g = await giftRepository.saveGift(draft({ scenes }));
    await expect(giftRepository.publishFreeShare(g)).rejects.toThrow('FREE_LIMIT_SCENES');
  });

  it('quà trả tiền hết hạn thì có thể gia hạn, hạn cộng dồn', async () => {
    const g = await giftRepository.saveGift(draft());
    const first = await giftRepository.unlockOrExtendGift({
      giftId: g.id,
      planTier: 'moment_30d',
      addons: [],
      currency: 'VND',
      provider: 'sandbox',
    });
    const ext = await giftRepository.unlockOrExtendGift({
      giftId: g.id,
      planTier: 'memory_1y',
      addons: [],
      currency: 'VND',
      provider: 'sandbox',
      isExtension: true,
    });
    expect(Date.parse(ext.gift.expiresAt!)).toBeGreaterThan(Date.parse(first.gift.expiresAt!) + 300 * 86_400_000);
  });
});

describe('Đo phễu', () => {
  it('ghi sự kiện vào nhật ký cục bộ, không ném lỗi', () => {
    track('studio_start', { props: { theme: 'love' } });
    const log = (window as unknown as { __lgEvents: () => { name: string }[] }).__lgEvents();
    expect(log.some((e) => e.name === 'studio_start')).toBe(true);
  });
});
