-- Progreso de práctica de MiGui.
-- Cada visitante entra con una sesión anónima de Supabase Auth
-- (Authentication → Sign In / Providers → "Allow anonymous sign-ins").

create table if not exists public.practice_progress (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  practice_id text not null,
  speed numeric(4, 2) not null check (speed > 0),
  completed_at timestamptz not null default now()
);

create index if not exists practice_progress_user_idx on public.practice_progress (user_id);

alter table public.practice_progress enable row level security;

create policy "Cada persona lee su propio progreso"
  on public.practice_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Cada persona guarda su propio progreso"
  on public.practice_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
