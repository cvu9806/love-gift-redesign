// Nguồn sự thật DUY NHẤT cho giá. Cả giao diện (src/config/plans.ts) lẫn
// Edge Function đều import file này, nên không thể lệch giá giữa màn hình
// người dùng thấy và số tiền máy chủ thật sự thu.
//
// File này phải là TypeScript thuần, không import gì, để chạy được trên cả
// Vite (trình duyệt) lẫn Deno (Supabase Edge Functions).
//
// Đơn vị "minor": VND tính bằng đồng, USD tính bằng cent.

export type PaidPlanId = 'moment_30d' | 'memory_1y' | 'lifetime';
export type PricedAddonId = 'vanity_url' | 'passcode_lock' | 'voice_note';
export type PayCurrency = 'VND' | 'USD';

/** Link gửi thử miễn phí: sống bao lâu trước khi hết hạn. */
export const FREE_SHARE_DAYS = 3;
/** Ngày ân hạn sau khi hết hạn, để người gửi kịp gia hạn. */
export const GRACE_DAYS = 7;
/** "Trọn đời" được lưu ở DB là 100 năm; giao diện hiển thị là "Trọn đời". */
export const LIFETIME_DAYS = 36500;

export interface PlanPricing {
  vnd: number;
  usdCents: number;
  /** Giá gia hạn; 0 nghĩa là không cần gia hạn. */
  renewVnd: number;
  renewUsdCents: number;
  days: number;
  /** Add-on đã gồm sẵn trong gói. */
  includes: PricedAddonId[];
}

export const PLAN_PRICING: Record<PaidPlanId, PlanPricing> = {
  moment_30d: { vnd: 49000, usdCents: 499, renewVnd: 49000, renewUsdCents: 499, days: 30, includes: [] },
  memory_1y: { vnd: 99000, usdCents: 999, renewVnd: 49000, renewUsdCents: 499, days: 365, includes: [] },
  lifetime: {
    vnd: 199000,
    usdCents: 1999,
    renewVnd: 0,
    renewUsdCents: 0,
    days: LIFETIME_DAYS,
    includes: ['vanity_url', 'passcode_lock', 'voice_note'],
  },
};

export const ADDON_PRICING: Record<PricedAddonId, { vnd: number; usdCents: number }> = {
  vanity_url: { vnd: 29000, usdCents: 299 },
  passcode_lock: { vnd: 19000, usdCents: 199 },
  voice_note: { vnd: 29000, usdCents: 299 },
};

export function isPaidPlan(id: string): id is PaidPlanId {
  return Object.prototype.hasOwnProperty.call(PLAN_PRICING, id);
}

export function isPricedAddon(id: string): id is PricedAddonId {
  return Object.prototype.hasOwnProperty.call(ADDON_PRICING, id);
}

/**
 * Số tiền phải thu, đơn vị minor. Add-on lạ bị bỏ qua (không bao giờ thu thêm
 * hoặc bớt theo dữ liệu client gửi lên). Gia hạn không kèm add-on.
 */
export function computeAmountMinor(params: {
  plan: PaidPlanId;
  addons: string[];
  currency: PayCurrency;
  isExtension: boolean;
}): number {
  const p = PLAN_PRICING[params.plan];
  if (params.isExtension) {
    return params.currency === 'VND' ? p.renewVnd : p.renewUsdCents;
  }
  const base = params.currency === 'VND' ? p.vnd : p.usdCents;
  const unique = Array.from(new Set(params.addons)).filter(isPricedAddon);
  const extra = unique.reduce((sum, id) => {
    if (p.includes.includes(id)) return sum;
    const a = ADDON_PRICING[id];
    return sum + (params.currency === 'VND' ? a.vnd : a.usdCents);
  }, 0);
  return base + extra;
}

/** Add-on thực sự có hiệu lực sau khi mua: đã có + vừa mua + gói tặng kèm. */
export function mergeAddons(existing: string[], bought: string[], plan: PaidPlanId): string[] {
  const all = [...existing, ...bought, ...PLAN_PRICING[plan].includes];
  return Array.from(new Set(all.filter(isPricedAddon)));
}

/** Hạn mới: gia hạn thì cộng dồn vào hạn còn lại, mua mới thì tính từ bây giờ. */
export function computeExpiry(params: {
  nowMs: number;
  currentExpiresAtMs: number | null;
  days: number;
  isExtension: boolean;
}): { expiresAt: string; graceUntil: string } {
  const base =
    params.isExtension && params.currentExpiresAtMs && params.currentExpiresAtMs > params.nowMs
      ? params.currentExpiresAtMs
      : params.nowMs;
  const day = 86_400_000;
  return {
    expiresAt: new Date(base + params.days * day).toISOString(),
    graceUntil: new Date(base + (params.days + GRACE_DAYS) * day).toISOString(),
  };
}
