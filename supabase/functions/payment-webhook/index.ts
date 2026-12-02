// Edge Function: nhận thông báo "đã thanh toán" từ payOS và Lemon Squeezy.
// Phải triển khai với --no-verify-jwt (xem supabase/config.toml) vì nhà cung
// cấp không gửi JWT của Supabase; bảo mật nằm ở chữ ký.
//
// An toàn:
//  - Kiểm chữ ký TRƯỚC khi đụng vào dữ liệu.
//  - payOS: kiểm thêm số tiền khớp với đơn đã tạo.
//  - Chốt đơn bằng một lệnh UPDATE có điều kiện status='pending', nên webhook
//    bị gửi lặp lại cũng chỉ mở khóa đúng một lần.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { computeExpiry, isPaidPlan, mergeAddons } from '../_shared/pricing.ts';
import { hmacSha256Hex, safeEqual, verifyPayosWebhook } from '../_shared/payos.ts';

const ok = (body: unknown = { ok: true }) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  const isLemon = req.headers.has('x-signature');
  let orderCode = '';
  let paidAmount: number | null = null;

  try {
    if (isLemon) {
      const secret = Deno.env.get('LEMONSQUEEZY_WEBHOOK_SECRET') ?? '';
      const received = (req.headers.get('x-signature') ?? '').toLowerCase();
      const expected = secret ? await hmacSha256Hex(raw, secret) : '';
      if (!secret || !safeEqual(expected, received)) return new Response('Invalid signature', { status: 401 });

      const payload = JSON.parse(raw);
      if (req.headers.get('x-event-name') !== 'order_created') return ok({ ignored: true });
      if (payload?.data?.attributes?.status !== 'paid') return ok({ ignored: true });
      orderCode = String(payload?.meta?.custom_data?.order_code ?? '');
    } else {
      const secret = Deno.env.get('PAYOS_CHECKSUM_KEY') ?? '';
      const payload = JSON.parse(raw);
      if (!(await verifyPayosWebhook(payload, secret))) return new Response('Invalid signature', { status: 401 });
      // payOS gửi một gói thử khi đăng ký webhook; có chữ ký hợp lệ nhưng không có đơn.
      const success = payload.success === true || payload.code === '00';
      if (!success || payload.data?.code !== '00') return ok({ ignored: true });
      orderCode = String(payload.data?.orderCode ?? '');
      paidAmount = Number(payload.data?.amount ?? 0);
    }
    if (!orderCode) return ok({ ignored: true });

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const { data: order } = await admin.from('orders').select('*').eq('order_code', orderCode).maybeSingle();
    if (!order) return ok({ ignored: true });
    if (order.status === 'paid') return ok({ duplicate: true });

    if (paidAmount !== null && paidAmount < Number(order.amount_minor)) {
      console.error('payment-webhook: số tiền thiếu', { orderCode, paidAmount, expected: order.amount_minor });
      return ok({ ignored: true, reason: 'AMOUNT_MISMATCH' });
    }

    // Chốt đơn: chỉ một lần thắng.
    const nowMs = Date.now();
    const { data: claimed } = await admin
      .from('orders')
      .update({ status: 'paid', paid_at: new Date(nowMs).toISOString() })
      .eq('id', order.id)
      .eq('status', 'pending')
      .select('id');
    if (!claimed || claimed.length !== 1) return ok({ duplicate: true });

    const { data: gift } = await admin
      .from('gifts')
      .select('id, slug, plan_tier, addons, expires_at')
      .eq('id', order.gift_id)
      .single();
    if (!gift) throw new Error('GIFT_NOT_FOUND');

    const isExtension = order.order_type === 'extend';
    const planKey = isExtension ? gift.plan_tier : order.plan_tier;
    if (!isPaidPlan(planKey)) throw new Error('BAD_PLAN');

    const { expiresAt, graceUntil } = computeExpiry({
      nowMs,
      currentExpiresAtMs: gift.expires_at ? new Date(gift.expires_at).getTime() : null,
      days: order.duration_days,
      isExtension,
    });

    const update: Record<string, unknown> = {
      status: 'published',
      is_paid: true,
      plan_tier: planKey,
      addons: isExtension ? gift.addons : mergeAddons(gift.addons ?? [], order.addons ?? [], planKey),
      published_at: new Date(nowMs).toISOString(),
      expires_at: expiresAt,
      grace_until: graceUntil,
    };

    // Link tên riêng: nếu vừa bị người khác lấy mất thì giữ link cũ, không làm hỏng việc mở khóa.
    if (order.custom_slug) {
      const { error } = await admin.from('gifts').update({ ...update, slug: order.custom_slug }).eq('id', gift.id);
      if (!error) return ok({ unlocked: true, orderCode });
    }
    const { error: updErr } = await admin.from('gifts').update(update).eq('id', gift.id);
    if (updErr) throw updErr;

    return ok({ unlocked: true, orderCode });
  } catch (err) {
    console.error('payment-webhook', err);
    // 500 để nhà cung cấp gửi lại; việc chốt đơn có điều kiện nên gửi lại là an toàn.
    return new Response(JSON.stringify({ error: 'INTERNAL' }), { status: 500 });
  }
});
