-- Marcar sesión como completada
alter table public.session_participants
  add column if not exists completed_at timestamptz;

-- Perfil público/privado
alter table public.profiles
  add column if not exists is_public boolean default true;
