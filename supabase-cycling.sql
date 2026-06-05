-- Añadir campos de ciclismo a sessions
alter table public.sessions
  add column if not exists session_type  text default 'manual',  -- 'manual' | 'gpx'
  add column if not exists distance_km   numeric,
  add column if not exists avg_speed_kmh numeric,
  add column if not exists elevation_m   integer,
  add column if not exists route_points  jsonb;  -- array de {lat, lon} muestreado
