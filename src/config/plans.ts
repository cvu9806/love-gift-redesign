import { AddonId, Currency, Locale, PlanTierId } from '../types/gift';
import {
  ADDON_PRICING,
  FREE_SHARE_DAYS,
  PLAN_PRICING,
  computeAmountMinor,
  isPaidPlan,
} from '../../supabase/functions/_shared/pricing';

// Giá KHÔNG viết tay ở đây: lấy từ supabase/functions/_shared/pricing.ts, cùng
// file mà máy chủ dùng để tính tiền thật. Sửa giá ở đúng một chỗ đó.
const usd = (cents: number) => Number((cents / 100).toFixed(2));

export interface PlanDefinition {
  id: PlanTierId;
  name: Record<Locale, string>;
  tagline: Record<Locale, string>;
  badge?: Record<Locale, string>;
  priceVnd: number;
  priceUsd: number;
  renewPriceVnd: number;
  renewPriceUsd: number;
  durationDays: number;
  durationLabel: Record<Locale, string>;
  maxImages: number;
  maxVideos: number;
  maxVideoMb: number;
  includesAddons: AddonId[];
  features: Record<Locale, string[]>;
  recommended?: boolean;
}

export interface AddonDefinition {
  id: AddonId;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  priceVnd: number;
  priceUsd: number;
}

export const PLANS: Record<PlanTierId, PlanDefinition> = {
  free_draft: {
    id: 'free_draft',
    name: { vi: 'Gửi thử miễn phí', en: 'Free share' },
    tagline: {
      vi: 'Xem trọn vẹn trước, gửi thử vài ngày — chưa cần trả tiền',
      en: 'See it in full first, share it for a few days — no payment yet',
    },
    priceVnd: 0,
    priceUsd: 0,
    renewPriceVnd: 0,
    renewPriceUsd: 0,
    durationDays: FREE_SHARE_DAYS,
    durationLabel: { vi: `${FREE_SHARE_DAYS} ngày`, en: `${FREE_SHARE_DAYS} days` },
    maxImages: 5,
    maxVideos: 1,
    maxVideoMb: 15,
    includesAddons: [],
    features: {
      vi: [
        'Xem trước trọn vẹn, không bị làm mờ',
        `Link gửi thử sống ${FREE_SHARE_DAYS} ngày`,
        'Tối đa 5 ảnh + 1 video (≤ 15MB)',
        'Có dòng "Làm bằng Love Gift" ở cuối',
      ],
      en: [
        'Full preview, nothing blurred',
        `Share link lives ${FREE_SHARE_DAYS} days`,
        'Up to 5 photos + 1 video (≤ 15MB)',
        '"Made with Love Gift" line at the end',
      ],
    },
  },
  moment_30d: {
    id: 'moment_30d',
    name: { vi: 'Khoảnh Khắc', en: 'Moment' },
    tagline: { vi: 'Hợp cho một dịp nhỏ, một lời chúc bất ngờ', en: 'For a small occasion or a surprise wish' },
    priceVnd: PLAN_PRICING.moment_30d.vnd,
    priceUsd: usd(PLAN_PRICING.moment_30d.usdCents),
    renewPriceVnd: PLAN_PRICING.moment_30d.renewVnd,
    renewPriceUsd: usd(PLAN_PRICING.moment_30d.renewUsdCents),
    durationDays: PLAN_PRICING.moment_30d.days,
    durationLabel: { vi: '30 ngày', en: '30 days' },
    maxImages: 10,
    maxVideos: 1,
    maxVideoMb: 20,
    includesAddons: PLAN_PRICING.moment_30d.includes,
    features: {
      vi: ['Link sống 30 ngày (+7 ngày ân hạn)', 'Tối đa 10 ảnh + 1 video (≤ 20MB)', 'Bỏ dòng thương hiệu', 'Mã QR để in lên thiệp'],
      en: ['Link lives 30 days (+7-day grace)', 'Up to 10 photos + 1 video (≤ 20MB)', 'No branding line', 'QR code for printed cards'],
    },
  },
  memory_1y: {
    id: 'memory_1y',
    name: { vi: 'Kỷ Niệm', en: 'Memory' },
    tagline: { vi: 'Giữ trọn một năm, gia hạn nhẹ nhàng', en: 'Keep it a full year, renew gently' },
    badge: { vi: 'Phổ biến nhất', en: 'Most popular' },
    priceVnd: PLAN_PRICING.memory_1y.vnd,
    priceUsd: usd(PLAN_PRICING.memory_1y.usdCents),
    renewPriceVnd: PLAN_PRICING.memory_1y.renewVnd,
    renewPriceUsd: usd(PLAN_PRICING.memory_1y.renewUsdCents),
    durationDays: PLAN_PRICING.memory_1y.days,
    durationLabel: { vi: '1 năm', en: '1 year' },
    maxImages: 25,
    maxVideos: 3,
    maxVideoMb: 30,
    includesAddons: PLAN_PRICING.memory_1y.includes,
    recommended: true,
    features: {
      vi: ['Lưu trữ 1 năm (gia hạn chỉ 49k/năm)', 'Tối đa 25 ảnh + 3 video (≤ 30MB)', 'Nhận lời cảm ơn từ người nhận', 'Xuất thẻ kỷ niệm 9:16 để khoe lên Story'],
      en: ['1-year hosting (renew at $4.99/yr)', 'Up to 25 photos + 3 videos (≤ 30MB)', 'Recipient thank-you guestbook', '9:16 keepsake card for Stories'],
    },
  },
  lifetime: {
    id: 'lifetime',
    name: { vi: 'Trọn Đời', en: 'Lifetime' },
    tagline: { vi: 'Trả một lần, giữ mãi — không phí gia hạn', en: 'Pay once, keep it for good — no renewal fees' },
    badge: { vi: 'Trả một lần', en: 'Pay once' },
    priceVnd: PLAN_PRICING.lifetime.vnd,
    priceUsd: usd(PLAN_PRICING.lifetime.usdCents),
    renewPriceVnd: PLAN_PRICING.lifetime.renewVnd,
    renewPriceUsd: usd(PLAN_PRICING.lifetime.renewUsdCents),
    durationDays: PLAN_PRICING.lifetime.days,
    durationLabel: { vi: 'Trọn đời', en: 'Lifetime' },
    maxImages: 50,
    maxVideos: 5,
    maxVideoMb: 40,
    includesAddons: PLAN_PRICING.lifetime.includes,
    features: {
      vi: ['Lưu giữ trọn đời, không phí gia hạn', 'Tối đa 50 ảnh + 5 video HD', 'Tặng sẵn link tên riêng, khóa mật mã và nhạc mở rộng', 'Ưu tiên tốc độ tải'],
      en: ['Kept for good, no renewal fees', 'Up to 50 photos + 5 HD videos', 'Includes custom link, passcode lock and extended soundtrack', 'Priority delivery'],
    },
  },
  bespoke: {
    id: 'bespoke',
    name: { vi: 'Dấu Ấn Bespoke', en: 'Bespoke Studio' },
    tagline: { vi: 'Đội ngũ đạo diễn & thiết kế riêng 1-1', en: '1-on-1 bespoke art direction by our studio' },
    badge: { vi: 'Độc bản 1-1', en: 'Concierge' },
    priceVnd: 499000,
    priceUsd: 49,
    renewPriceVnd: 99000,
    renewPriceUsd: 9.99,
    durationDays: 730,
    durationLabel: { vi: '2–5 năm', en: '2–5 years' },
    maxImages: 60,
    maxVideos: 8,
    maxVideoMb: 50,
    includesAddons: ['vanity_url', 'passcode_lock', 'voice_note'],
    features: {
      vi: ['Biên tập kịch bản, chỉnh màu & nhịp nhạc', 'Hiệu ứng 3D & bảng màu tùy biến riêng', 'Hỗ trợ Thiệp cưới 3D / Cầu hôn / NFC', 'Bàn giao trong 24–48 giờ'],
      en: ['Custom storytelling, color & music edit', 'Bespoke 3D particles & art direction', 'Wedding 3D, Proposals & NFC cards', 'Delivered within 24–48 hours'],
    },
  },
};

export const SELF_SERVE_PLANS: PlanDefinition[] = [
  PLANS.moment_30d,
  PLANS.memory_1y,
  PLANS.lifetime,
];

export const ADDONS: AddonDefinition[] = [
  {
    id: 'vanity_url',
    name: { vi: 'Link tên miền đẹp', en: 'Custom Vanity Link' },
    description: { vi: 'VD: /g/minh-gui-lan thay cho mã ngẫu nhiên', en: 'e.g. /g/alex-and-emma instead of random ID' },
    priceVnd: ADDON_PRICING.vanity_url.vnd,
    priceUsd: usd(ADDON_PRICING.vanity_url.usdCents),
  },
  {
    id: 'passcode_lock',
    name: { vi: 'Khóa bí mật dấu sáp', en: 'Wax-Seal Passcode Lock' },
    description: { vi: 'Nhập ngày kỷ niệm hoặc mật mã để mở quà', en: 'Require a special date or secret code to unlock' },
    priceVnd: ADDON_PRICING.passcode_lock.vnd,
    priceUsd: usd(ADDON_PRICING.passcode_lock.usdCents),
  },
  {
    id: 'voice_note',
    name: { vi: 'Gói âm thanh cảm xúc mở rộng', en: 'Extended Ambient Soundtrack' },
    description: { vi: 'Mở khóa toàn bộ bộ nhạc nền điện ảnh độc quyền', en: 'Unlock all signature cinematic ambient scores' },
    priceVnd: ADDON_PRICING.voice_note.vnd,
    priceUsd: usd(ADDON_PRICING.voice_note.usdCents),
  },
];

export function formatMoney(amount: number, currency: Currency): string {
  if (currency === 'VND') {
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}đ`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function calculateCheckoutTotal(
  planId: PlanTierId,
  selectedAddons: AddonId[],
  currency: Currency,
  isExtension = false
): number {
  if (!isPaidPlan(planId)) return 0;
  const minor = computeAmountMinor({
    plan: planId,
    addons: selectedAddons,
    currency,
    isExtension,
  });
  return currency === 'VND' ? minor : Number((minor / 100).toFixed(2));
}
