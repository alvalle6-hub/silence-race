-- =============================================
-- THE SILENCE RACE — Supabase Schema
-- Run this in the Supabase SQL Editor
-- =============================================

-- 1. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text,
  full_name       text not null,
  sport           text not null check (sport in ('swimming','cycling','running','climbing','triathlon')),
  level           text not null check (level in ('beginner','intermediate','advanced','elite')),
  avg_rating      numeric(3,1) default 0,
  review_count    integer default 0,
  created_at      timestamptz default now()
);

-- 2. SESSIONS
create table if not exists public.sessions (
  id               uuid primary key default gen_random_uuid(),
  creator_id       uuid not null references public.profiles(id) on delete cascade,
  title            text,
  sport            text not null check (sport in ('swimming','cycling','running','climbing','triathlon')),
  level            text not null check (level in ('beginner','intermediate','advanced','elite')),
  location         text not null,
  date             date not null,
  time             time not null,
  max_participants integer not null default 3 check (max_participants between 2 and 10),
  description      text,
  created_at       timestamptz default now()
);

-- 3. SESSION PARTICIPANTS
create table if not exists public.session_participants (
  session_id  uuid not null references public.sessions(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  joined_at   timestamptz default now(),
  primary key (session_id, user_id)
);

-- 4. REVIEWS
create table if not exists public.reviews (
  id           uuid primary key default gen_random_uuid(),
  reviewer_id  uuid not null references public.profiles(id) on delete cascade,
  reviewee_id  uuid not null references public.profiles(id) on delete cascade,
  session_id   uuid not null references public.sessions(id) on delete cascade,
  stars        integer not null check (stars between 1 and 5),
  answers      jsonb default '{}',
  created_at   timestamptz default now(),
  unique (reviewer_id, reviewee_id, session_id)
);

-- =============================================
-- TRIGGER: auto-create profile on signup
-- Uses SECURITY DEFINER to bypass RLS since
-- auth.uid() is null before email confirmation
-- =============================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, sport, level)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'User'),
    coalesce(new.raw_user_meta_data->>'sport', 'running'),
    coalesce(new.raw_user_meta_data->>'level', 'beginner')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

alter table public.profiles            enable row level security;
alter table public.sessions            enable row level security;
alter table public.session_participants enable row level security;
alter table public.reviews             enable row level security;

-- PROFILES
do $$ begin
  create policy "Public profiles are viewable by everyone" on profiles for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Users can insert their own profile" on profiles for insert with check (auth.uid() = id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Users can update their own profile" on profiles for update using (auth.uid() = id);
exception when duplicate_object then null; end $$;

-- SESSIONS
do $$ begin
  create policy "Sessions are viewable by everyone" on sessions for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users can create sessions" on sessions for insert with check (auth.uid() = creator_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Creators can update their sessions" on sessions for update using (auth.uid() = creator_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Creators can delete their sessions" on sessions for delete using (auth.uid() = creator_id);
exception when duplicate_object then null; end $$;

-- SESSION PARTICIPANTS
do $$ begin
  create policy "Participants are viewable by everyone" on session_participants for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users can join sessions" on session_participants for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Users can leave sessions" on session_participants for delete using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

-- REVIEWS
do $$ begin
  create policy "Reviews are viewable by everyone" on reviews for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users can create reviews" on reviews for insert with check (auth.uid() = reviewer_id);
exception when duplicate_object then null; end $$;

-- =============================================
-- INDEXES
-- =============================================
create index if not exists sessions_date_time_idx        on sessions (date, time);
create index if not exists sessions_sport_idx            on sessions (sport);
create index if not exists sessions_creator_id_idx       on sessions (creator_id);
create index if not exists session_participants_sid_idx  on session_participants (session_id);
create index if not exists session_participants_uid_idx  on session_participants (user_id);
create index if not exists reviews_reviewee_id_idx       on reviews (reviewee_id);
