import QRCode from 'qrcode';
import { AddonId, Currency, GiftRecord, PlanTierId } from '../types/gift';
import { isLiveMode, ensureUserId, getSupabase } from './cloud/client';
import { cloudRepository } from './cloud/cloudRepository';
import { giftRepository } from './giftRepository';
import { buildShareUrl } from '../lib/publicUrl';

export interface CheckoutSession {
  orderCode: string;
  provider: 'payos' | 'lemonsqueezy' | 'sandbox';
  currency: Currency;
  amountMinor: number;
  /** Trang thanh toán của nhà cung cấp (payOS hiện danh sách app ngân hàng; Lemon Squeezy hiện form thẻ). */
  checkoutUrl?: string;
  /** Chuỗi VietQR để vẽ mã QR ngay trong app. */
  qrCode?: string;
  expiresAt?: number;
}

export type PaymentErrorCode =
  | 'UNAUTHENTICATED'
  | 'NOT_OWNER'
  | 'SLUG_TAKEN'
  | 'INVALID_SLUG'
  | 'NOT_EXTENDABLE'
  | 'PROVIDER_FAILED'
  | 'NETWORK'
  | 'UNKNOWN';

export class PaymentError extends Error {
  code: PaymentErrorCode;
  constructor(code: PaymentErrorCode) {
    super(code);
    this.code = code;
  }
}

function mapError(serverCode: string | undefined): PaymentErrorCode {
  switch (serverCode) {
    case 'UNAUTHENTICATED':
    case 'NOT_OWNER':
    case 'SLUG_TAKEN':
    case 'INVALID_SLUG':
    case 'NOT_EXTENDABLE':
      return serverCode;
    case 'PAYOS_CREATE_FAILED':
    case 'LEMONSQUEEZY_CREATE_FAILED':
    case 'PAYOS_NOT_CONFIGURED':
    case 'LEMONSQUEEZY_NOT_CONFIGURED':
      return 'PROVIDER_FAILED';
    default:
      return 'UNKNOWN';
  }
}

/** Tạo phiên thanh toán thật. Số tiền do MÁY CHỦ tính; ta chỉ nói gói nào, add-on nào. */
export async function createLiveCheckout(params: {
  gift: GiftRecord;
  planTier: PlanTierId;
  addons: AddonId[];
  currency: Currency;
  isExtension: boolean;
  customSlug?: string;
}): Promise<CheckoutSession> {
  await ensureUserId();
  const { data, error } = await getSupabase().functions.invoke('create-payment', {
    body: {
      giftId: params.gift.id,
      planTier: params.planTier,
      addons: params.addons,
      currency: params.currency,
      orderType: params.isExtension ? 'extend' : 'unlock',
      customSlug: params.customSlug,
      returnUrl: buildShareUrl(`/g/${params.gift.slug}`),
    },
  });
  if (error) {
    let code: string | undefined;
    try {
      const ctx = (error as { context?: Response }).context;
      code = ctx ? ((await ctx.json()) as { error?: string }).error : undefined;
    } catch {
      /* không đọc được thân phản hồi */
    }
    throw new PaymentError(code ? mapError(code) : 'NETWORK');
  }
  const d = data as Partial<CheckoutSession> & { error?: string };
  if (!d || d.error || !d.orderCode) throw new PaymentError(mapError(d?.error));
  return {
    orderCode: d.orderCode,
    provider: d.provider as CheckoutSession['provider'],
    currency: params.currency,
    amountMinor: Number(d.amountMinor ?? 0),
    checkoutUrl: d.checkoutUrl,
    qrCode: d.qrCode,
    expiresAt: d.expiresAt,
  };
}

export async function qrToDataUrl(text: string, width = 320): Promise<string> {
  return QRCode.toDataURL(text, { width, margin: 1, errorCorrectionLevel: 'M' });
}

// --- Đơn đang chờ: nhớ qua lần chuyển trang sang cổng thanh toán --------------

const PENDING_KEY = 'lg.pendingOrder.v1';

export function rememberPendingOrder(orderCode: string, giftId: string): void {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ orderCode, giftId, t: Date.now() }));
  } catch {
    /* bỏ qua */
  }
}

export function readPendingOrder(): { orderCode: string; giftId: string } | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { orderCode: string; giftId: string; t: number };
    // Đơn quá 1 giờ coi như bỏ.
    if (!v.orderCode || Date.now() - v.t > 3600_000) return null;
    return { orderCode: v.orderCode, giftId: v.giftId };
  } catch {
    return null;
  }
}

export function clearPendingOrder(): void {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* bỏ qua */
  }
}

export type OrderOutcome = 'paid' | 'failed' | 'expired' | 'timeout' | 'aborted';

/** Hỏi trạng thái đơn đến khi tiền về, hết hạn, hoặc người dùng thoát. */
export async function waitForPayment(
  orderCode: string,
  opts: { signal?: AbortSignal; intervalMs?: number; timeoutMs?: number } = {}
): Promise<OrderOutcome> {
  const interval = opts.intervalMs ?? 3000;
  const deadline = Date.now() + (opts.timeoutMs ?? 15 * 60_000);
  const sb = getSupabase();
  while (Date.now() < deadline) {
    if (opts.signal?.aborted) return 'aborted';
    const { data } = await sb.rpc('get_order_status', { p_order_code: orderCode });
    if (data === 'paid') return 'paid';
    if (data === 'failed') return 'failed';
    if (data === 'expired') return 'expired';
    await new Promise((r) => setTimeout(r, interval));
  }
  return 'timeout';
}

/** Sau khi tiền về: lấy lại quà đã mở khóa (link có thể đã đổi nếu mua link tên riêng). */
export async function fetchUnlockedGift(giftId: string): Promise<GiftRecord | null> {
  if (!isLiveMode()) return null;
  return cloudRepository.getOwnedById(giftId);
}

export { giftRepository };
