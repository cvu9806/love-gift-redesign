import { Currency, PlanTierId } from '../types/gift';

export interface ProductionConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  r2PublicUrl: string;
  isConfigured: boolean;
}

export function getProductionConfig(): ProductionConfig {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
  const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';
  const r2PublicUrl = (import.meta.env.VITE_R2_PUBLIC_URL as string | undefined) ?? '';
  return {
    supabaseUrl,
    supabaseAnonKey,
    r2PublicUrl,
    isConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

/**
 * Calls the production Supabase Edge Function `r2-presign` when cloud env vars are active.
 */
export async function requestR2PresignedUpload(params: {
  giftId: string;
  mediaType: 'image' | 'video' | 'audio';
  contentType: string;
  contentLength: number;
  isDraft?: boolean;
}): Promise<{ objectKey: string; uploadUrl: string; publicUrl: string }> {
  const cfg = getProductionConfig();
  if (!cfg.isConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED_USING_SANDBOX');
  }
  const res = await fetch(`${cfg.supabaseUrl}/functions/v1/r2-presign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${cfg.supabaseAnonKey}`,
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('R2_PRESIGN_FAILED');
  return res.json();
}

/**
 * Calls the production Supabase Edge Function `create-payment` (PayOS VND or LemonSqueezy USD).
 */
export async function createProductionPaymentSession(params: {
  giftId: string;
  planTier: PlanTierId;
  currency: Currency;
  orderType?: 'unlock' | 'extend';
  addons?: string[];
}): Promise<{
  orderId: string;
  orderCode: string;
  provider: string;
  qrTransferNote?: string;
  checkoutUrl?: string;
}> {
  const cfg = getProductionConfig();
  if (!cfg.isConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED_USING_SANDBOX');
  }
  const res = await fetch(`${cfg.supabaseUrl}/functions/v1/create-payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${cfg.supabaseAnonKey}`,
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('CREATE_PAYMENT_FAILED');
  return res.json();
}
