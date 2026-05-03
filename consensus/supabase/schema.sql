-- ============================================================================
-- The Consensus - Universal Polling & Community App
-- Supabase / PostgreSQL schema
-- ============================================================================
-- Run this in the Supabase SQL editor. It is idempotent where reasonable.

-- Extensions ------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ============================================================================
-- 1. USERS  (public profile mirror of auth.users)
-- ============================================================================
create table if not exists public.users (
  id               uuid primary key references auth.users(id) on delete cascade,
  username         text unique not null,
  email            text unique,
  avatar_url       text,
  bio              text,
  reputation_score integer not null default 0,
  is_streamer      boolean not null default false,
  is_admin         boolean not null default false,
  created_at       timestamptz not null default now()
);

create index if not exists users_username_trgm_idx
  on public.users using gin (username gin_trgm_ops);

-- Auto-create a public.users row when a new auth.users row is inserted
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate     text;
  suffix        integer := 0;
begin
  base_username := coalesce(
    new.raw_user_meta_data->>'username',
    split_part(coalesce(new.email,''), '@', 1),
    'user'
  );
  -- sanitize
  base_username := regexp_replace(lower(base_username), '[^a-z0-9_]+', '', 'g');
  if length(base_username) < 3 then
    base_username := 'user' || substr(new.id::text, 1, 6);
  end if;

  candidate := base_username;
  while exists (select 1 from public.users where username = candidate) loop
    suffix := suffix + 1;
    candidate := base_username || suffix::text;
  end loop;

  insert into public.users (id, username, email, avatar_url)
  values (
    new.id,
    candidate,
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. POLLS  (Entity A vs Entity B, category-agnostic)
-- ============================================================================
create table if not exists public.polls (
  id             uuid primary key default uuid_generate_v4(),
  title          text not null,
  description    text,
  entity_a_name  text not null,
  entity_a_image text,
  entity_b_name  text not null,
  entity_b_image text,
  category       text not null default 'Battle Rap',
  rounds         integer not null default 1,  -- 1 = overall winner only
  status         text not null default 'active' check (status in ('active','archived')),
  featured       boolean not null default false,
  created_by     uuid references public.users(id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists polls_category_idx on public.polls(category);
create index if not exists polls_status_idx on public.polls(status);
create index if not exists polls_created_at_idx on public.polls(created_at desc);
create index if not exists polls_title_trgm_idx on public.polls using gin (title gin_trgm_ops);

-- ============================================================================
-- 3. VOTES
-- ============================================================================
create table if not exists public.votes (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.users(id) on delete cascade,
  poll_id       uuid not null references public.polls(id) on delete cascade,
  choice        text not null check (choice in ('A','B','TIE')),
  round_details jsonb,  -- e.g. {"1":"A","2":"B","3":"A"}
  created_at    timestamptz not null default now(),
  unique (user_id, poll_id)
);

create index if not exists votes_poll_idx on public.votes(poll_id);
create index if not exists votes_user_idx on public.votes(user_id);

-- ============================================================================
-- 4. COMMENTS  (nested threading)
-- ============================================================================
create table if not exists public.comments (
  id                uuid primary key default uuid_generate_v4(),
  poll_id           uuid not null references public.polls(id) on delete cascade,
  user_id           uuid not null references public.users(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  content           text not null check (char_length(content) between 1 and 4000),
  upvotes           integer not null default 0,
  downvotes         integer not null default 0,
  is_flagged        boolean not null default false,
  created_at        timestamptz not null default now()
);

create index if not exists comments_poll_idx on public.comments(poll_id, created_at desc);
create index if not exists comments_parent_idx on public.comments(parent_comment_id);

-- Comment reactions (so users can't spam upvote)
create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  value      smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- Keep aggregate counts on comments in sync
create or replace function public.sync_comment_counts()
returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    if new.value = 1  then update public.comments set upvotes   = upvotes   + 1 where id = new.comment_id; end if;
    if new.value = -1 then update public.comments set downvotes = downvotes + 1 where id = new.comment_id; end if;
  elsif (tg_op = 'DELETE') then
    if old.value = 1  then update public.comments set upvotes   = greatest(upvotes   - 1, 0) where id = old.comment_id; end if;
    if old.value = -1 then update public.comments set downvotes = greatest(downvotes - 1, 0) where id = old.comment_id; end if;
  elsif (tg_op = 'UPDATE') then
    if old.value <> new.value then
      if new.value = 1 then
        update public.comments set upvotes = upvotes + 1, downvotes = greatest(downvotes - 1, 0) where id = new.comment_id;
      else
        update public.comments set downvotes = downvotes + 1, upvotes = greatest(upvotes - 1, 0) where id = new.comment_id;
      end if;
    end if;
  end if;
  return null;
end;$$;

drop trigger if exists trg_sync_comment_counts on public.comment_reactions;
create trigger trg_sync_comment_counts
after insert or update or delete on public.comment_reactions
for each row execute function public.sync_comment_counts();

-- ============================================================================
-- 5. STREAMER OVERLAYS  (Creator Suite)
-- ============================================================================
create table if not exists public.streamer_overlays (
  id             uuid primary key default uuid_generate_v4(),
  streamer_id    uuid not null references public.users(id) on delete cascade,
  poll_id        uuid references public.polls(id) on delete set null,
  overlay_token  text unique not null default encode(gen_random_bytes(24), 'hex'),
  twitch_channel text,
  youtube_channel_id text,
  audience_split jsonb not null default '{"A":0,"B":0,"TIE":0}'::jsonb,
  is_live        boolean not null default false,
  theme          text not null default 'dark',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists overlays_streamer_idx on public.streamer_overlays(streamer_id);

-- ============================================================================
-- 6. REPORTS  (moderation queue)
-- ============================================================================
create table if not exists public.reports (
  id          uuid primary key default uuid_generate_v4(),
  reporter_id uuid references public.users(id) on delete set null,
  comment_id  uuid references public.comments(id) on delete cascade,
  reason      text not null,
  status      text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at  timestamptz not null default now()
);

-- ============================================================================
-- AGGREGATE VIEW — poll vote tallies (fast for UI)
-- ============================================================================
create or replace view public.poll_tallies as
select
  p.id               as poll_id,
  count(v.id)        as total_votes,
  count(*) filter (where v.choice = 'A')   as votes_a,
  count(*) filter (where v.choice = 'B')   as votes_b,
  count(*) filter (where v.choice = 'TIE') as votes_tie
from public.polls p
left join public.votes v on v.poll_id = p.id
group by p.id;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.users               enable row level security;
alter table public.polls               enable row level security;
alter table public.votes               enable row level security;
alter table public.comments            enable row level security;
alter table public.comment_reactions   enable row level security;
alter table public.streamer_overlays   enable row level security;
alter table public.reports             enable row level security;

-- USERS -----------------------------------------------------------------------
drop policy if exists "users_select_all"  on public.users;
create policy "users_select_all"  on public.users for select using (true);

drop policy if exists "users_update_self" on public.users;
create policy "users_update_self" on public.users for update using (auth.uid() = id);

-- POLLS -----------------------------------------------------------------------
drop policy if exists "polls_select_all" on public.polls;
create policy "polls_select_all" on public.polls for select using (true);

drop policy if exists "polls_insert_auth" on public.polls;
create policy "polls_insert_auth" on public.polls for insert
  with check (auth.uid() is not null);

drop policy if exists "polls_update_owner_or_admin" on public.polls;
create policy "polls_update_owner_or_admin" on public.polls for update
  using (
    auth.uid() = created_by
    or exists (select 1 from public.users u where u.id = auth.uid() and u.is_admin)
  );

-- VOTES -----------------------------------------------------------------------
drop policy if exists "votes_select_all" on public.votes;
create policy "votes_select_all" on public.votes for select using (true);

drop policy if exists "votes_insert_self" on public.votes;
create policy "votes_insert_self" on public.votes for insert
  with check (auth.uid() = user_id);

drop policy if exists "votes_update_self" on public.votes;
create policy "votes_update_self" on public.votes for update
  using (auth.uid() = user_id);

drop policy if exists "votes_delete_self" on public.votes;
create policy "votes_delete_self" on public.votes for delete
  using (auth.uid() = user_id);

-- COMMENTS --------------------------------------------------------------------
drop policy if exists "comments_select_all" on public.comments;
create policy "comments_select_all" on public.comments for select
  using (is_flagged = false or auth.uid() = user_id
    or exists (select 1 from public.users u where u.id = auth.uid() and u.is_admin));

drop policy if exists "comments_insert_self" on public.comments;
create policy "comments_insert_self" on public.comments for insert
  with check (auth.uid() = user_id);

drop policy if exists "comments_update_self" on public.comments;
create policy "comments_update_self" on public.comments for update
  using (auth.uid() = user_id);

drop policy if exists "comments_delete_self_or_admin" on public.comments;
create policy "comments_delete_self_or_admin" on public.comments for delete
  using (
    auth.uid() = user_id
    or exists (select 1 from public.users u where u.id = auth.uid() and u.is_admin)
  );

-- COMMENT REACTIONS -----------------------------------------------------------
drop policy if exists "reactions_select_all" on public.comment_reactions;
create policy "reactions_select_all" on public.comment_reactions for select using (true);

drop policy if exists "reactions_upsert_self" on public.comment_reactions;
create policy "reactions_upsert_self" on public.comment_reactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "reactions_update_self" on public.comment_reactions;
create policy "reactions_update_self" on public.comment_reactions for update
  using (auth.uid() = user_id);

drop policy if exists "reactions_delete_self" on public.comment_reactions;
create policy "reactions_delete_self" on public.comment_reactions for delete
  using (auth.uid() = user_id);

-- OVERLAYS --------------------------------------------------------------------
drop policy if exists "overlays_select_all" on public.streamer_overlays;
create policy "overlays_select_all" on public.streamer_overlays for select using (true);

drop policy if exists "overlays_insert_self" on public.streamer_overlays;
create policy "overlays_insert_self" on public.streamer_overlays for insert
  with check (auth.uid() = streamer_id);

drop policy if exists "overlays_update_self" on public.streamer_overlays;
create policy "overlays_update_self" on public.streamer_overlays for update
  using (auth.uid() = streamer_id);

drop policy if exists "overlays_delete_self" on public.streamer_overlays;
create policy "overlays_delete_self" on public.streamer_overlays for delete
  using (auth.uid() = streamer_id);

-- REPORTS ---------------------------------------------------------------------
drop policy if exists "reports_insert_auth" on public.reports;
create policy "reports_insert_auth" on public.reports for insert
  with check (auth.uid() is not null);

drop policy if exists "reports_select_admin" on public.reports;
create policy "reports_select_admin" on public.reports for select
  using (exists (select 1 from public.users u where u.id = auth.uid() and u.is_admin));

-- ============================================================================
-- REALTIME — make sure the tables are in the realtime publication
-- ============================================================================
alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.comment_reactions;
alter publication supabase_realtime add table public.streamer_overlays;
