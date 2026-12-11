create table public.practice_notes (
  practice_slug text not null,
  position smallint not null check (position between 1 and 32),
  note_name text not null,
  octave smallint not null,
  frequency_hz double precision not null check (frequency_hz > 0),
  string_number smallint not null check (string_number between 1 and 6),
  fret smallint not null check (fret between 0 and 24),
  finger smallint not null check (finger between 0 and 4),
  instruction text not null,
  finger_label text not null,
  primary key (practice_slug, position)
);

alter table public.practice_notes enable row level security;
grant usage on schema public to anon, authenticated;
grant select on table public.practice_notes to anon, authenticated;

create policy "Anyone can read published practice notes"
on public.practice_notes
for select
to anon, authenticated
using (true);

insert into public.practice_notes
  (practice_slug, position, note_name, octave, frequency_hz, string_number, fret, finger, instruction, finger_label)
values
  ('first-string-demo', 1, 'Mi', 4, 329.63, 1, 0, 0, 'Toca la primera cuerda al aire. No pongas ningún dedo.', 'Sin dedo · cuerda al aire'),
  ('first-string-demo', 2, 'Fa', 4, 349.23, 1, 1, 1, 'Presiona la primera cuerda en el traste 1 con el dedo índice.', 'Dedo 1 · índice'),
  ('first-string-demo', 3, 'Sol', 4, 392.00, 1, 3, 3, 'Presiona la primera cuerda en el traste 3 con el dedo anular.', 'Dedo 3 · anular'),
  ('first-string-demo', 4, 'La', 4, 440.00, 1, 5, 4, 'Presiona la primera cuerda en el traste 5 con el dedo meñique.', 'Dedo 4 · meñique');
