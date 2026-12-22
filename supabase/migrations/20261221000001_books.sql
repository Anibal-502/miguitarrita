-- Lectura de libros completos: páginas leídas, lecciones y tope diario de lecturas.

alter table public.documents add column if not exists page_count integer check (page_count > 0);

-- Lo que se leyó de cada página, tal cual. Permite pausar y seguir sin volver a pagar por leerla.
create table if not exists public.book_pages (
  document_id bigint not null references public.documents (id) on delete cascade,
  page integer not null check (page > 0),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reading jsonb not null,
  read_at timestamptz not null default now(),
  primary key (document_id, page)
);

alter table public.book_pages enable row level security;

drop policy if exists "Cada persona gestiona sus páginas" on public.book_pages;
create policy "Cada persona gestiona sus páginas"
  on public.book_pages for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = (select auth.uid()))
  );

-- Lecciones creadas desde el material propio: libro (documento) → unidad → lección.
create table if not exists public.user_practices (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id bigint not null references public.documents (id) on delete cascade,
  title text not null,
  events jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.user_practices
  add column if not exists unit text not null default '',
  add column if not exists goal text not null default '',
  add column if not exists page integer not null default 1,
  -- Orden de la lección dentro de la página donde empieza.
  add column if not exists page_order integer not null default 0,
  add column if not exists tempo integer not null default 72 check (tempo between 20 and 300),
  add column if not exists meter_beats integer not null default 4,
  add column if not exists meter_unit integer not null default 4,
  add column if not exists key_fifths integer not null default 0 check (key_fifths between -7 and 7),
  add column if not exists warnings jsonb not null default '[]',
  add column if not exists reviewed boolean not null default false;

create unique index if not exists user_practices_place_idx
  on public.user_practices (document_id, page, page_order);
create index if not exists user_practices_user_idx on public.user_practices (user_id);

alter table public.user_practices enable row level security;

drop policy if exists "Cada persona gestiona sus lecciones" on public.user_practices;
create policy "Cada persona gestiona sus lecciones"
  on public.user_practices for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = (select auth.uid()))
  );

grant select, insert, update, delete on public.book_pages, public.user_practices to authenticated;

-- Cuántas páginas se han mandado a leer. Solo la Edge Function (service_role) la toca:
-- con RLS y sin políticas, nadie más puede verla ni cambiarla.
create table if not exists public.page_reading_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  claimed_at timestamptz not null default now()
);

create index if not exists page_reading_usage_claimed_idx on public.page_reading_usage (claimed_at);
alter table public.page_reading_usage enable row level security;
revoke all on public.page_reading_usage from anon, authenticated;

-- Reserva una lectura si quedan para esta persona y para el proyecto en las últimas 24 horas.
create or replace function public.claim_page_reading(p_user uuid, p_user_limit integer, p_total_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Una reserva a la vez, para que dos peticiones simultáneas no pasen el tope.
  perform pg_advisory_xact_lock(hashtext('migui.claim_page_reading'));
  if (select count(*) from public.page_reading_usage
      where claimed_at > now() - interval '24 hours') >= p_total_limit
    or (select count(*) from public.page_reading_usage
        where user_id = p_user and claimed_at > now() - interval '24 hours') >= p_user_limit
  then
    return false;
  end if;
  insert into public.page_reading_usage (user_id) values (p_user);
  return true;
end;
$$;

revoke execute on function public.claim_page_reading(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_page_reading(uuid, integer, integer) to service_role;
