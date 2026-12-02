-- Love Gift Production Schema (PostgreSQL / Supabase)
-- Includes Retention Tiers, Grace Period, Cloudflare R2 media tracking,
-- Dual Currency Orders (VND/USD), Sensory Rituals, Golden Vouchers, and B2B2C Partners.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  preferred_locale text not null default 'vi' check (preferred_locale in ('vi', 'en')),
  created_at timestamptz not null default now()
);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  slug text not null unique,
  locale text not null default 'vi' check (locale in ('vi', 'en')),
  theme_id text not null check (theme_id in ('love', 'birthday', 'family', 'gratitude', 'graduation', 'timeline', 'globe', 'starmap', 'baby', 'memorial')),
  plan_tier text not null default 'free_draft' check (plan_tier in ('free_draft', 'moment_30d', 'memory_1y', 'forever_5y', 'bespoke')),
  title text not null,
  recipient_name text not null,
  sender_name text not null,
  opening_quote text default '',
  letter_content text not null default '',
  passcode_hash text,
  unlock_at timestamptz,
  voice_letter_r2_key text,
  allow_group_contributions boolean not null default true,
  opening_ritual text not null default 'wax_bloom' check (opening_ritual in ('wax_bloom', 'heartbeat_sync', 'blow_candle')),
  ambient_effect text not null default 'petals' check (ambient_effect in ('petals', 'snow', 'fireflies')),
  whisper_lines jsonb not null default '[]'::jsonb,
  gift_voucher jsonb,
  partner_brand_name text,
  music_track_id text not null default 'moonlight_rose',
  addons jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published', 'expired', 'archived')),
  is_paid boolean not null default false,
  storage_bytes bigint not null default 0,
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  expires_at timestamptz,
  grace_until timestamptz
);

create index if not exists idx_gifts_slug on public.gifts(slug);
create index if not exists idx_gifts_status_grace on public.gifts(status, grace_until);

create table if not exists public.story_scenes (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  sort_order int not null default 0,
  media_type text not null check (media_type in ('image', 'video')),
  r2_object_key text not null,
  media_url text not null,
  layout_style text not null default 'ken_burns',
  chapter_title text not null default '',
  caption text not null default '',
  date_label text not null default '',
  size_bytes bigint not null default 0,
  is_secret_scratch boolean not null default false,
  contributor_name text,
  created_at timestamptz not null default now()
);

create index if not exists idx_scenes_gift_order on public.story_scenes(gift_id, sort_order);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  order_code text not null unique,
  order_type text not null default 'unlock' check (order_type in ('unlock', 'extend')),
  plan_tier text not null,
  addons jsonb not null default '[]'::jsonb,
  duration_days int not null,
  currency text not null check (currency in ('VND', 'USD')),
  amount_minor bigint not null,
  provider text not null check (provider in ('payos', 'sepay', 'lemonsqueezy', 'stripe', 'sandbox')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  checkout_url text,
  qr_code_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.gift_reactions (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  sender_label text not null,
  emotion_emoji text not null default '❤️',
  message text not null,
  voice_reply_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.bespoke_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  locale text not null default 'vi',
  customer_name text not null,
  contact_info text not null,
  occasion text not null,
  target_date text,
  budget_tier text not null,
  currency text not null default 'VND',
  story_brief text,
  status text not null default 'new' check (status in ('new', 'contacting', 'in_production', 'delivered')),
  created_at timestamptz not null default now()
);

create table if not exists public.partner_vouchers (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid references public.profiles(id) on delete set null,
  shop_name text not null,
  voucher_code text not null unique,
  plan_tier text not null default 'moment_30d',
  activated_gift_id uuid references public.gifts(id) on delete set null,
  activated_at timestamptz,
  created_at timestamptz not null default now()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.gifts enable row level security;
alter table public.story_scenes enable row level security;
alter table public.orders enable row level security;
alter table public.gift_reactions enable row level security;
alter table public.bespoke_requests enable row level security;
alter table public.partner_vouchers enable row level security;

-- Published active gifts are publicly readable by slug (excluding raw passcode_hash via view/RPC in production)
create policy "Public read published gifts"
  on public.gifts for select
  using (status = 'published' and is_paid = true);

create policy "Owners manage own gifts"
  on public.gifts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Public read scenes of published gifts"
  on public.story_scenes for select
  using (
    exists (
      select 1 from public.gifts g
      where g.id = story_scenes.gift_id
        and (g.status = 'published' or g.user_id = auth.uid())
    )
  );

create policy "Allow group contributions when enabled"
  on public.story_scenes for insert
  with check (
    exists (
      select 1 from public.gifts g
      where g.id = story_scenes.gift_id
        and g.allow_group_contributions = true
        and g.status = 'published'
    )
  );

create policy "Public insert reactions on published gifts"
  on public.gift_reactions for insert
  with check (
    exists (
      select 1 from public.gifts g
      where g.id = gift_reactions.gift_id and g.status = 'published'
    )
  );

create policy "Public read reactions on published gifts"
  on public.gift_reactions for select
  using (
    exists (
      select 1 from public.gifts g
      where g.id = gift_reactions.gift_id and g.status = 'published'
    )
  );

create policy "Anyone can submit bespoke request"
  on public.bespoke_requests for insert
  with check (true);
