// Supabase Edge Function: Create Dual-Gateway Checkout Session
// - VND -> PayOS / SePay VietQR dynamic QR code
// - USD -> LemonSqueezy Hosted Checkout (Visa / Mastercard / Apple Pay)

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PLAN_PRICES: Record<string, { vnd: number; usdCents: number; days: number }> = {
  moment_30d: { vnd: 49000, usdCents: 499, days: 30 },
  memory_1y: { vnd: 99000, usdCents: 999, days: 365 },
  forever_5y: { vnd: 249000, usdCents: 2499, days: 1825 },
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const { giftId, planTier, currency, orderType = 'unlock', addons = [] } = await req.json();
    const plan = PLAN_PRICES[planTier];
    if (!giftId || !plan || !['VND', 'USD'].includes(currency)) {
      return new Response(JSON.stringify({ error: 'INVALID_CHECKOUT_REQUEST' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const orderCode = `LG${Date.now().toString().slice(-8)}`;
    const amountMinor = currency === 'VND' ? plan.vnd : plan.usdCents;
    const provider = currency === 'VND' ? 'payos' : 'lemonsqueezy';

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        gift_id: giftId,
        order_code: orderCode,
        order_type: orderType,
        plan_tier: planTier,
        addons,
        duration_days: plan.days,
        currency,
        amount_minor: amountMinor,
        provider,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;

    // Provider-specific handoff payload (PayOS VietQR or LemonSqueezy Checkout URL)
    const responsePayload =
      provider === 'payos'
        ? {
            orderId: order.id,
            orderCode,
            provider,
            currency,
            amountMinor,
            qrTransferNote: orderCode,
          }
        : {
            orderId: order.id,
            orderCode,
            provider,
            currency,
            amountMinor,
            checkoutUrl: `${Deno.env.get('LEMONSQUEEZY_CHECKOUT_BASE') ?? ''}?checkout[custom][order_code]=${orderCode}`,
          };

    return new Response(JSON.stringify(responsePayload), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
