// Supabase Edge Function: Verified Payment Webhook (PayOS VietQR & LemonSqueezy Global)
// Verifies HMAC-SHA256 signature, marks order PAID, unlocks gift, and calculates expires_at + 7-day grace period.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function verifyHmacHex(rawBody: string, secret: string, receivedHex: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (expectedHex.length !== receivedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ receivedHex.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req: Request) => {
  try {
    const rawBody = await req.text();
    const provider = req.headers.get('x-signature') ? 'lemonsqueezy' : 'payos';
    const receivedSig =
      req.headers.get('x-signature') ?? req.headers.get('x-payos-signature') ?? '';
    const secret =
      provider === 'lemonsqueezy'
        ? Deno.env.get('LEMONSQUEEZY_WEBHOOK_SECRET') ?? ''
        : Deno.env.get('PAYOS_CHECKSUM_KEY') ?? '';

    if (!secret || !(await verifyHmacHex(rawBody, secret, receivedSig))) {
      return new Response('Invalid signature', { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const orderCode =
      provider === 'lemonsqueezy'
        ? payload?.meta?.custom_data?.order_code
        : payload?.data?.orderCode;

    if (!orderCode) {
      return new Response('Missing order code', { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('order_code', String(orderCode))
      .single();

    if (!order || order.status === 'paid') {
      return new Response('OK', { status: 200 });
    }

    const now = Date.now();
    const expiresAt = new Date(now + order.duration_days * 86400_000).toISOString();
    const graceUntil = new Date(now + (order.duration_days + 7) * 86400_000).toISOString();

    await supabase
      .from('orders')
      .update({ status: 'paid', paid_at: new Date(now).toISOString() })
      .eq('id', order.id);

    await supabase
      .from('gifts')
      .update({
        status: 'published',
        is_paid: true,
        plan_tier: order.plan_tier,
        published_at: new Date(now).toISOString(),
        expires_at: expiresAt,
        grace_until: graceUntil,
      })
      .eq('id', order.gift_id);

    return new Response(JSON.stringify({ unlocked: true, orderCode }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
