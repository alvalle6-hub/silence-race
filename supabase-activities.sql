-- ACTIVIDADES
create table if not exists public.activities (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  name             text,
  sport            text not null,
  date             timestamptz not null,
  distance_m       numeric,        -- metros
  duration_s       integer,        -- segundos
  avg_speed_ms     numeric,        -- m/s
  elevation_gain_m numeric,        -- metros de desnivel positivo
  file_type        text,           -- 'fit' | 'gpx'
  created_at       timestamptz default now()
);

alter table public.activities enable row level security;

do $$ begin
  create policy "Actividades visibles para todos"
    on activities for select using (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Usuario puede insertar sus actividades"
    on activities for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Usuario puede borrar sus actividades"
    on activities for delete using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

create index if not exists activities_user_id_idx on activities (user_id);
create index if not exists activities_date_idx    on activities (date desc);
