// Edge Function: tạo phiên thanh toán.
//   VND -> payOS (VietQR, tiền về thẳng tài khoản ngân hàng của chủ dự án)
//   USD -> Lemon Squeezy (merchant of record: họ lo thuế VAT/GST/sales tax)
//
// Nguyên tắc: MÁY CHỦ quyết định số tiền. Client chỉ nói "gói nào, add-on nào";
// giá lấy từ _shared/pricing.ts. Người gọi phải đăng nhập (kể cả ẩn danh) và
// phải là chủ của món quà.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { computeAmountMinor, isPaidPlan, mergeAddons, PLAN_PRICING } from '../_shared/pricing.ts';
import { signPayosData } from '../_shared/payos.ts';

const CORS = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]{2,40}$/;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '');

  try {
    // 1. Ai đang gọi?
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user) return json({ error: 'UNAUTHENTICATED' }, 401);

    const body = await req.json();
    const giftId = String(body.giftId ?? '');
    const currency = body.currency === 'USD' ? 'USD' : body.currency === 'VND' ? 'VND' : null;
    const isExtension = body.orderType === 'extend';
    const addons: string[] = Array.isArray(body.addons) ? body.addons.map(String) : [];
    const returnUrl = String(body.returnUrl ?? '');
    if (!giftId || !currency) return json({ error: 'INVALID_CHECKOUT_REQUEST' }, 400);
    if (!siteUrl || !returnUrl.startsWith(siteUrl)) return json({ error: 'INVALID_RETURN_URL' }, 400);

    const admin = createClient(url, service);

    // 2. Có phải quà của người này không?
    const { data: gift } = await admin
      .from('gifts')
      .select('id, user_id, slug, plan_tier, is_paid, addons, title')
      .eq('id', giftId)
      .maybeSingle();
    if (!gift || gift.user_id !== user.id) return json({ error: 'NOT_OWNER' }, 403);

    // 3. Gói nào, bao nhiêu tiền (máy chủ tự tính)
    const planKey = isExtension ? gift.plan_tier : String(body.planTier ?? '');
    if (!isPaidPlan(planKey)) return json({ error: 'INVALID_PLAN' }, 400);
    if (isExtension && (!gift.is_paid || PLAN_PRICING[planKey].renewVnd === 0)) {
      return json({ error: 'NOT_EXTENDABLE' }, 400);
    }
    const amountMinor = computeAmountMinor({ plan: planKey, addons, currency, isExtension });
    if (amountMinor <= 0) return json({ error: 'INVALID_AMOUNT' }, 400);

    // 4. Link tên riêng (nếu có mua)
    let customSlug: string | null = null;
    const effectiveAddons = isExtension ? [] : mergeAddons(gift.addons ?? [], addons, planKey);
    const wantsVanity = !isExtension && effectiveAddons.includes('vanity_url');
    if (wantsVanity && body.customSlug) {
      const s = String(body.customSlug).toLowerCase();
      if (!SLUG_RE.test(s)) return json({ error: 'INVALID_SLUG' }, 400);
      if (s !== gift.slug) {
        const { data: taken } = await admin.from('gifts').select('id').eq('slug', s).maybeSingle();
        if (taken) return json({ error: 'SLUG_TAKEN' }, 409);
        customSlug = s;
      }
    }

    // 5. Ghi đơn "chờ trả"
    const provider = currency === 'VND' ? 'payos' : 'lemonsqueezy';
    const orderCodeNum = Date.now() * 10 + Math.floor(Math.random() * 10);
    const orderCode = String(orderCodeNum);
    const { data: order, error: insertErr } = await admin
      .from('orders')
      .insert({
        gift_id: gift.id,
        user_id: user.id,
        order_code: orderCode,
        order_type: isExtension ? 'extend' : 'unlock',
        plan_tier: planKey,
        addons: isExtension ? [] : addons.filter((a) => ['vanity_url', 'passcode_lock', 'voice_note'].includes(a)),
        duration_days: PLAN_PRICING[planKey].days,
        currency,
        amount_minor: amountMinor,
        provider,
        status: 'pending',
        custom_slug: customSlug,
      })
      .select('id')
      .single();
    if (insertErr || !order) throw insertErr ?? new Error('ORDER_INSERT_FAILED');

    // 6. Giao cho nhà cung cấp
    if (provider === 'payos') {
      const clientId = Deno.env.get('PAYOS_CLIENT_ID');
      const apiKey = Deno.env.get('PAYOS_API_KEY');
      const checksum = Deno.env.get('PAYOS_CHECKSUM_KEY');
      if (!clientId || !apiKey || !checksum) throw new Error('PAYOS_NOT_CONFIGURED');

      // payOS giới hạn mô tả 9 ký tự với tài khoản ngân hàng chưa liên kết qua payOS.
      const description = 'LOVEGIFT';
      const cancelUrl = returnUrl;
      const signature = await signPayosData(
        { amount: amountMinor, cancelUrl, description, orderCode: orderCodeNum, returnUrl },
        checksum
      );
      const expiredAt = Math.floor(Date.now() / 1000) + 15 * 60;
      const res = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-client-id': clientId, 'x-api-key': apiKey },
        body: JSON.stringify({
          orderCode: orderCodeNum,
          amount: amountMinor,
          description,
          cancelUrl,
          returnUrl,
          signature,
          expiredAt,
          items: [{ name: String(gift.title).slice(0, 60) || 'Love Gift', quantity: 1, price: amountMinor }],
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || payload.code !== '00' || !payload.data) {
        await admin.from('orders').update({ status: 'failed' }).eq('id', order.id);
        return json({ error: 'PAYOS_CREATE_FAILED', detail: payload.desc ?? null }, 502);
      }
      await admin
        .from('orders')
        .update({
          provider_ref: payload.data.paymentLinkId ?? null,
          checkout_url: payload.data.checkoutUrl ?? null,
          qr_code_url: payload.data.qrCode ?? null,
        })
        .eq('id', order.id);
      return json({
        orderCode,
        provider,
        currency,
        amountMinor,
        checkoutUrl: payload.data.checkoutUrl,
        qrCode: payload.data.qrCode,
        expiresAt: expiredAt * 1000,
      });
    }

    // Lemon Squeezy
    const lsKey = Deno.env.get('LEMONSQUEEZY_API_KEY');
    const lsStore = Deno.env.get('LEMONSQUEEZY_STORE_ID');
    const lsVariant = Deno.env.get('LEMONSQUEEZY_VARIANT_ID');
    if (!lsKey || !lsStore || !lsVariant) throw new Error('LEMONSQUEEZY_NOT_CONFIGURED');
    const lsRes = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${lsKey}`,
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
      },
      body: JSON.stringify({
        data: {
          type: 'checkouts',
          attributes: {
            custom_price: amountMinor,
            product_options: {
              name: 'Love Gift',
              description: String(gift.title).slice(0, 120),
              redirect_url: returnUrl,
            },
            checkout_data: { custom: { order_code: orderCode } },
          },
          relationships: {
            store: { data: { type: 'stores', id: String(lsStore) } },
            variant: { data: { type: 'variants', id: String(lsVariant) } },
          },
        },
      }),
    });
    const lsPayload = await lsRes.json().catch(() => ({}));
    const checkoutUrl = lsPayload?.data?.attributes?.url;
    if (!lsRes.ok || !checkoutUrl) {
      await admin.from('orders').update({ status: 'failed' }).eq('id', order.id);
      return json({ error: 'LEMONSQUEEZY_CREATE_FAILED' }, 502);
    }
    await admin.from('orders').update({ checkout_url: checkoutUrl }).eq('id', order.id);
    return json({ orderCode, provider, currency, amountMinor, checkoutUrl });
  } catch (err) {
    console.error('create-payment', err);
    return json({ error: 'INTERNAL', detail: String((err as Error)?.message ?? err) }, 500);
  }
});
