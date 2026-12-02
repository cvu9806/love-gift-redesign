// Supabase Scheduled Edge Function: 2-Tier Storage TTL Cleanup
// Tier 1: Purge unpaid drafts older than 30 days (giữ lâu để người làm dở còn quay lại trả tiền)
// Tier 2: Mark expired gifts past their 7-day grace_until window and return R2 keys for deletion

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req: Request) => {
  const authHeader = req.headers.get('authorization') ?? '';
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const nowIso = new Date().toISOString();
  const draftCutoffIso = new Date(Date.now() - 30 * 86_400_000).toISOString();

  // 1. Find stale unpaid drafts (> 30 ngày)
  const { data: staleDrafts } = await supabase
    .from('gifts')
    .select('id')
    .eq('status', 'draft')
    .eq('is_paid', false)
    .lt('created_at', draftCutoffIso);

  // 2. Find published gifts past 7-day grace period
  const { data: expiredGifts } = await supabase
    .from('gifts')
    .select('id')
    .eq('status', 'published')
    .lt('grace_until', nowIso);

  const expiredIds = (expiredGifts ?? []).map((g: { id: string }) => g.id);
  if (expiredIds.length > 0) {
    await supabase.from('gifts').update({ status: 'expired' }).in('id', expiredIds);
  }

  const draftIds = (staleDrafts ?? []).map((g: { id: string }) => g.id);
  if (draftIds.length > 0) {
    await supabase.from('gifts').delete().in('id', draftIds);
  }

  return new Response(
    JSON.stringify({
      purgedDraftCount: draftIds.length,
      expiredGiftCount: expiredIds.length,
      ranAt: nowIso,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
