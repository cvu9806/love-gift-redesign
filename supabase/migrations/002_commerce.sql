-- Love Gift — 002: đưa app từ "chạy thử" sang "bán được".
--
-- Làm 6 việc:
--   1. Đổi gói forever_5y thành lifetime (Trọn đời).
--   2. Cho phép người tạo quà KHÔNG cần đăng ký (đăng nhập ẩn danh của Supabase),
--      vì bắt đăng ký trước khi trả tiền là cách mất khách nhanh nhất.
--   3. Chỉ cho người lạ đọc quà qua hàm get_gift_public, không đọc thẳng bảng,
--      để không lộ mã khóa và không lộ quà chưa xuất bản.
--   4. Giới hạn bản gửi thử miễn phí ngay tại máy chủ (không tin client).
--   5. Kho ảnh/video (Supabase Storage) với quyền ghi theo từng người dùng.
--   6. Bảng sự kiện để đo phễu: xem quà -> mở thanh toán -> trả tiền.

-- ---------------------------------------------------------------------------
-- 1. Đổi tên gói
-- ---------------------------------------------------------------------------
alter table public.gifts drop constraint if exists gifts_plan_tier_check;
update public.gifts set plan_tier = 'lifetime' where plan_tier = 'forever_5y';
alter table public.gifts
  add constraint gifts_plan_tier_check
  check (plan_tier in ('free_draft', 'moment_30d', 'memory_1y', 'lifetime', 'bespoke'));
update public.orders set plan_tier = 'lifetime' where plan_tier = 'forever_5y';

-- ---------------------------------------------------------------------------
-- 2. Người dùng ẩn danh
-- ---------------------------------------------------------------------------
alter table public.profiles alter column email drop not null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Bù hồ sơ cho người dùng đã có từ trước.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Cột còn thiếu so với dữ liệu giao diện đang dùng
-- ---------------------------------------------------------------------------
alter table public.gifts add column if not exists voice_letter_url text;
alter table public.gifts add column if not exists star_map_config jsonb;
alter table public.gifts add column if not exists free_shared_at timestamptz;

alter table public.story_scenes alter column r2_object_key drop not null;
alter table public.story_scenes add column if not exists location_name text;
alter table public.story_scenes add column if not exists lat double precision;
alter table public.story_scenes add column if not exists lng double precision;

alter table public.orders add column if not exists provider_ref text;
alter table public.orders add column if not exists custom_slug text;
alter table public.orders add column if not exists payer_email text;

-- ---------------------------------------------------------------------------
-- 3. Quyền đọc: người lạ chỉ đọc qua hàm, không đọc thẳng bảng
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published gifts" on public.gifts;
drop policy if exists "Public read scenes of published gifts" on public.story_scenes;

create policy "Owners manage own scenes"
  on public.story_scenes for all
  using (exists (select 1 from public.gifts g where g.id = story_scenes.gift_id and g.user_id = auth.uid()))
  with check (exists (select 1 from public.gifts g where g.id = story_scenes.gift_id and g.user_id = auth.uid()));

create policy "Owners read own orders"
  on public.orders for select
  using (user_id = auth.uid());

-- Đọc một món quà đã xuất bản (đã trả tiền HOẶC đang trong thời gian gửi thử).
-- Quà quá thời gian ân hạn trả về null. Không bao giờ trả user_id.
create or replace function public.get_gift_public(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  g public.gifts;
  result jsonb;
begin
  select * into g from public.gifts where slug = p_slug and status = 'published';
  if not found then
    return null;
  end if;
  if g.grace_until is not null and now() > g.grace_until then
    return null;
  end if;

  update public.gifts set view_count = view_count + 1 where id = g.id;

  select to_jsonb(g) - 'user_id'
    || jsonb_build_object(
      'story_scenes',
      coalesce((select jsonb_agg(to_jsonb(s) order by s.sort_order)
                from public.story_scenes s where s.gift_id = g.id), '[]'::jsonb),
      'gift_reactions',
      coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc)
                from public.gift_reactions r where r.gift_id = g.id), '[]'::jsonb)
    )
  into result;

  return result;
end;
$$;

grant execute on function public.get_gift_public(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Gửi thử miễn phí: giới hạn thực thi ở máy chủ
-- ---------------------------------------------------------------------------
create or replace function public.publish_free_share(p_gift_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  g public.gifts;
  scene_count int;
  video_bytes bigint;
  free_days constant int := 3;
begin
  select * into g from public.gifts where id = p_gift_id;
  if not found or g.user_id is distinct from auth.uid() then
    raise exception 'NOT_OWNER';
  end if;

  if g.is_paid then
    return jsonb_build_object('status', g.status, 'expires_at', g.expires_at, 'already_paid', true);
  end if;

  select count(*), coalesce(sum(size_bytes) filter (where media_type = 'video'), 0)
    into scene_count, video_bytes
  from public.story_scenes where gift_id = g.id;

  if scene_count > 6 then
    raise exception 'FREE_LIMIT_SCENES';
  end if;
  if video_bytes > 15 * 1024 * 1024 then
    raise exception 'FREE_LIMIT_VIDEO';
  end if;

  update public.gifts
     set status = 'published',
         plan_tier = 'free_draft',
         published_at = coalesce(published_at, now()),
         free_shared_at = coalesce(free_shared_at, now()),
         expires_at = coalesce(free_shared_at, now()) + make_interval(days => free_days),
         grace_until = coalesce(free_shared_at, now()) + make_interval(days => free_days + 7)
   where id = g.id
  returning * into g;

  return jsonb_build_object('status', g.status, 'expires_at', g.expires_at);
end;
$$;

grant execute on function public.publish_free_share(uuid) to authenticated;

-- Trạng thái đơn để giao diện hỏi lại đến khi tiền về. Chỉ lộ trạng thái.
create or replace function public.get_order_status(p_order_code text)
returns text
language sql
security definer
set search_path = public
stable
as $$
  select status from public.orders where order_code = p_order_code;
$$;

grant execute on function public.get_order_status(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Kho ảnh/video
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-media',
  'gift-media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/wav']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "gift-media public read" on storage.objects;
create policy "gift-media public read"
  on storage.objects for select
  using (bucket_id = 'gift-media');

drop policy if exists "gift-media owner write" on storage.objects;
create policy "gift-media owner write"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "gift-media owner delete" on storage.objects;
create policy "gift-media owner delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 6. Sự kiện đo phễu
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id text not null check (length(session_id) <= 64),
  name text not null check (length(name) <= 64),
  gift_slug text check (gift_slug is null or length(gift_slug) <= 80),
  props jsonb not null default '{}'::jsonb check (pg_column_size(props) <= 2048)
);

create index if not exists idx_events_name_time on public.events(name, created_at desc);

alter table public.events enable row level security;

drop policy if exists "Anyone can record events" on public.events;
create policy "Anyone can record events"
  on public.events for insert
  with check (true);
-- Cố ý KHÔNG có policy select: chỉ chủ dự án đọc được qua SQL Editor / service role.

-- Phễu theo ngày: bao nhiêu phiên đi qua từng bước. Xem trong SQL Editor.
create or replace view public.funnel_daily as
select
  date_trunc('day', created_at)::date as day,
  count(distinct session_id) filter (where name = 'studio_start') as studio_start,
  count(distinct session_id) filter (where name = 'preview_open') as preview_open,
  count(distinct session_id) filter (where name = 'checkout_open') as checkout_open,
  count(distinct session_id) filter (where name = 'payment_started') as payment_started,
  count(distinct session_id) filter (where name = 'payment_paid') as payment_paid,
  count(distinct session_id) filter (where name = 'free_share') as free_share,
  count(distinct session_id) filter (where name = 'recipient_open') as recipient_open,
  count(distinct session_id) filter (where name = 'recipient_finale') as recipient_finale,
  count(distinct session_id) filter (where name = 'recipient_cta_click') as recipient_cta_click
from public.events
group by 1
order by 1 desc;

revoke all on public.funnel_daily from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. KHÓA LỖ HỔNG: chủ quà không được tự đặt is_paid / hạn dùng / gói.
--    Chính sách RLS "Owners manage own gifts" cho phép ghi mọi cột; nếu không
--    thu hẹp ở mức cột thì ai cũng tự mở khóa miễn phí bằng một lệnh PATCH.
--    Chỉ máy chủ (service role: webhook, publish_free_share) được ghi các cột
--    trạng thái/thanh toán.
-- ---------------------------------------------------------------------------
revoke insert, update on public.gifts from authenticated, anon;

grant insert (
  id, user_id, slug, locale, theme_id, title, recipient_name, sender_name,
  opening_quote, letter_content, passcode_hash, unlock_at, voice_letter_url,
  allow_group_contributions, opening_ritual, ambient_effect, whisper_lines,
  gift_voucher, star_map_config, partner_brand_name, music_track_id, storage_bytes
) on public.gifts to authenticated;

grant update (
  locale, theme_id, title, recipient_name, sender_name,
  opening_quote, letter_content, passcode_hash, unlock_at, voice_letter_url,
  allow_group_contributions, opening_ritual, ambient_effect, whisper_lines,
  gift_voucher, star_map_config, partner_brand_name, music_track_id, storage_bytes
) on public.gifts to authenticated;

-- Đơn hàng: client chỉ được ĐỌC đơn của mình, không ghi.
revoke insert, update, delete on public.orders from authenticated, anon;

-- Phản hồi / cảnh góp: người ngoài chỉ được thêm, không sửa/xóa của người khác.
revoke update, delete on public.gift_reactions from anon;
