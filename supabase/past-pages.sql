-- supabase/past-pages.sql — columns for preference-built walks and Past Pages.
--
-- APPLIED to the shared project on 2026-11-24 (migration
-- "preferences_and_past_pages", together with supabase/preferences.sql).
-- Kept here as a record; don't run it again.

-- Walks: the planned checkpoints (from Preferences), with a place name each.
-- Written by the left phone at GO (src/app/landing.tsx); place names are
-- filled in a moment later by reverse geocoding (src/lib/walkPlan.ts).
alter table public.walks add column checkpoints jsonb not null default '[]'::jsonb;
comment on column public.walks.checkpoints is
  'Planned checkpoints in order: [{id: "A", lat, lng, place: "Escondido Rd" | null}]. Place names come from reverse geocoding and name Past Pages cards.';

-- Reflections: drawings (SVG stroke paths) and a user-chosen title.
alter table public.reflections add column strokes jsonb;
alter table public.reflections add column title text check (title is null or length(title) between 1 and 80);
comment on column public.reflections.strokes is 'Drawing reflections: [{d: "<svg path>"}], drawn on a pad on the right phone.';
comment on column public.reflections.title is 'Past Pages rename. Null = use the default place name.';

-- Past Pages renames a reflection, so reflections now need UPDATE too.
create policy "prototype: anon update reflections" on public.reflections
  for update to anon, authenticated using (true) with check (true);
