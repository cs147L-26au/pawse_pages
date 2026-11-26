-- supabase/preferences.sql — the table behind the Preferences screen.
--
-- APPLIED to the shared project on 2026-11-24 (migration
-- "preferences_and_past_pages", together with supabase/past-pages.sql).
-- Kept here as a record; don't run it again (`create table` would fail).
--
-- One row per pair code (see getSyncCode() in src/lib/pairing.ts).
-- Other screens read the walk end point (end_lat / end_lng) from here.
-- Limits match src/config/preferences.ts and src/config/walkTypes.ts.
-- If you change a column, update PreferencesRow, getPreferences and
-- savePreferences in src/lib/db.ts to match, and keep the checks in step with
-- MINUTES and WALK_TYPES.
--
-- Stale rows: pair codes are 4 random digits per app session, so a later
-- pairing can draw an old code. Rows are kept, but loadPreferences ignores
-- rows older than PREFERENCES_MAX_AGE_HOURS (src/lib/preferences.ts).

create table public.preferences (
  pair_code       text primary key check (pair_code ~ '^[0-9]{4}$'),
  ends_in_loop    boolean     not null default true,
  planned_minutes integer     not null default 15
                  check (planned_minutes between 5 and 300 and planned_minutes % 5 = 0),
  walk_type       text        not null default 'Reflective'
                  check (walk_type in ('Reflective', 'Gentle', 'Steady', 'Brisk')),
  end_lat         double precision,
  end_lng         double precision,
  updated_at      timestamptz not null default now(),
  check ((end_lat is null) = (end_lng is null))
);

alter table public.preferences enable row level security;

-- No auth yet: open access, matching the policies on `walks`
-- (read / insert / update for anon + authenticated; no delete).
create policy "prototype: anon read preferences" on public.preferences
  for select to anon, authenticated using (true);
create policy "prototype: anon insert preferences" on public.preferences
  for insert to anon, authenticated with check (true);
create policy "prototype: anon update preferences" on public.preferences
  for update to anon, authenticated using (true) with check (true);
