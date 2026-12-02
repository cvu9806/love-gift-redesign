import { AddonId, Currency, Locale, PlanTierId } from '../types/gift';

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
    name: { vi: 'Nháp Xem Trước', en: 'Free Preview' },
    tagline: { vi: 'Tạo thử miễn phí, hài lòng mới trả tiền', en: 'Create for free, pay only when you love it' },
    priceVnd: 0,
    priceUsd: 0,
    renewPriceVnd: 0,
    renewPriceUsd: 0,
    durationDays: 1,
    durationLabel: { vi: '24 giờ', en: '24 hours' },
    maxImages: 5,
    maxVideos: 1,
    maxVideoMb: 15,
    includesAddons: [],
    features: {
      vi: ['Đầy đủ 5 bối cảnh 3D WebGL', 'Có watermark xem trước', 'Khóa mờ phần Mở Thư Dấu Sáp'],
      en: ['All 5 WebGL 3D themes', 'Preview watermark', 'Blurred wax-seal letter climax'],
    },
  },
  moment_30d: {
    id: 'moment_30d',
    name: { vi: 'Khoảnh Khắc', en: 'Moment' },
    tagline: { vi: 'Hoàn hảo cho món quà bất ngờ trong dịp lễ', en: 'Perfect for a surprise celebration' },
    priceVnd: 49000,
    priceUsd: 4.99,
    renewPriceVnd: 49000,
    renewPriceUsd: 4.99,
    durationDays: 30,
    durationLabel: { vi: '30 ngày', en: '30 days' },
    maxImages: 10,
    maxVideos: 1,
    maxVideoMb: 20,
    includesAddons: [],
    features: {
      vi: ['Lưu trữ 30 ngày (+7 ngày ân hạn)', 'Tối đa 10 ảnh + 1 video (≤ 20MB)', 'Xóa watermark, mở trọn Thư Dấu Sáp', 'Link chia sẻ & Mã QR in thiệp'],
      en: ['30-day hosting (+7-day grace period)', 'Up to 10 photos + 1 video (≤ 20MB)', 'No watermark & full wax-seal letter', 'Shareable link & printable QR card'],
    },
  },
  memory_1y: {
    id: 'memory_1y',
    name: { vi: 'Kỷ Niệm', en: 'Memory' },
    tagline: { vi: 'Lưu giữ trọn vẹn một năm yêu thương', en: 'Cherish your story for a full year' },
    badge: { vi: 'Phổ biến nhất', en: 'Most Popular' },
    priceVnd: 99000,
    priceUsd: 9.99,
    renewPriceVnd: 49000,
    renewPriceUsd: 4.99,
    durationDays: 365,
    durationLabel: { vi: '1 năm', en: '1 year' },
    maxImages: 25,
    maxVideos: 3,
    maxVideoMb: 30,
    includesAddons: [],
    recommended: true,
    features: {
      vi: ['Lưu trữ 1 năm (gia hạn chỉ 49k/năm)', 'Tối đa 25 ảnh + 3 video (≤ 30MB)', 'Nhận lời cảm ơn từ người nhận', 'Xuất thẻ kỷ niệm 9:16 khoe Story'],
      en: ['1-year hosting (renew at $4.99/yr)', 'Up to 25 photos + 3 videos (≤ 30MB)', 'Recipient thank-you guestbook', '9:16 Story keepsake card export'],
    },
  },
  forever_5y: {
    id: 'forever_5y',
    name: { vi: 'Mãi Mãi', en: 'Forever' },
    tagline: { vi: 'Không gian lưu niệm cao cấp nhất', en: 'Our signature long-term keepsake vault' },
    badge: { vi: 'Tiết kiệm nhất', en: 'Best Value' },
    priceVnd: 249000,
    priceUsd: 24.99,
    renewPriceVnd: 99000,
    renewPriceUsd: 9.99,
    durationDays: 1825,
    durationLabel: { vi: '5 năm', en: '5 years' },
    maxImages: 50,
    maxVideos: 5,
    maxVideoMb: 40,
    includesAddons: ['vanity_url', 'passcode_lock', 'voice_note'],
    features: {
      vi: ['Lưu trữ 5 năm (+7 ngày ân hạn)', 'Tối đa 50 ảnh + 5 video HD', 'Tặng sẵn Link tên riêng + Khóa mật mã', 'Ưu tiên tốc độ CDN toàn cầu'],
      en: ['5-year hosting (+7-day grace period)', 'Up to 50 photos + 5 HD videos', 'Includes Vanity URL + Secret Passcode', 'Global CDN priority delivery'],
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
  PLANS.forever_5y,
];

export const ADDONS: AddonDefinition[] = [
  {
    id: 'vanity_url',
    name: { vi: 'Link tên miền đẹp', en: 'Custom Vanity Link' },
    description: { vi: 'VD: /g/minh-gui-lan thay cho mã ngẫu nhiên', en: 'e.g. /g/alex-and-emma instead of random ID' },
    priceVnd: 29000,
    priceUsd: 2.99,
  },
  {
    id: 'passcode_lock',
    name: { vi: 'Khóa bí mật dấu sáp', en: 'Wax-Seal Passcode Lock' },
    description: { vi: 'Nhập ngày kỷ niệm hoặc mật mã để mở quà', en: 'Require a special date or secret code to unlock' },
    priceVnd: 19000,
    priceUsd: 1.99,
  },
  {
    id: 'voice_note',
    name: { vi: 'Gói âm thanh cảm xúc mở rộng', en: 'Extended Ambient Soundtrack' },
    description: { vi: 'Mở khóa toàn bộ bộ nhạc nền điện ảnh độc quyền', en: 'Unlock all signature cinematic ambient scores' },
    priceVnd: 29000,
    priceUsd: 2.99,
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
  const plan = PLANS[planId];
  if (!plan) return 0;
  if (isExtension) {
    return currency === 'VND' ? plan.renewPriceVnd : plan.renewPriceUsd;
  }
  const base = currency === 'VND' ? plan.priceVnd : plan.priceUsd;
  const addonSum = selectedAddons.reduce((sum, addonId) => {
    if (plan.includesAddons.includes(addonId)) return sum;
    const def = ADDONS.find((a) => a.id === addonId);
    if (!def) return sum;
    return sum + (currency === 'VND' ? def.priceVnd : def.priceUsd);
  }, 0);
  return Number((base + addonSum).toFixed(2));
}
