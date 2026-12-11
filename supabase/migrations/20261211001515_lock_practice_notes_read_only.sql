drop policy if exists "Anyone can read published practice notes" on public.practice_notes;

create policy "Anyone can read practice notes"
on public.practice_notes
for select
to anon, authenticated
using (true);

revoke all privileges on table public.practice_notes from anon, authenticated;
grant select on table public.practice_notes to anon, authenticated;
