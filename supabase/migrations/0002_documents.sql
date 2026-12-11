-- Material de estudio que sube cada persona (por ejemplo, su libro Suzuki).
-- Se guarda en un bucket PRIVADO: cada archivo vive en una carpeta con el id
-- de su dueño y solo esa cuenta puede leerlo.

insert into storage.buckets (id, name, public)
values ('documentos', 'documentos', false)
on conflict (id) do nothing;

create policy "Cada persona sube a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Cada persona lee su carpeta"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.documents (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  -- uploaded → analyzing → review → ready
  status text not null default 'uploaded'
    check (status in ('uploaded', 'analyzing', 'review', 'ready', 'failed')),
  rights_confirmed boolean not null check (rights_confirmed),
  created_at timestamptz not null default now()
);

alter table public.documents enable row level security;

create policy "Cada persona ve sus documentos"
  on public.documents for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Cada persona registra sus documentos"
  on public.documents for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Cada persona actualiza sus documentos"
  on public.documents for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
