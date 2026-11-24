-- supabase/preferences.sql — the table behind the Preferences screen.
-- Not applied yet. To enable saving to Supabase, follow the checklist at the
-- top of src/lib/preferences.ts. Item 1 is this file: check the TODO below,
-- then paste it into the Supabase dashboard → SQL Editor and run it. Flip
-- SAVE_TO_SUPABASE only once the whole checklist is done.
-- One row per pair code (see getSyncCode() in src/lib/pairing.ts).
-- Other screens read the walk end point (end_lat / end_lng) from here.
-- Limits match src/config/preferences.ts and src/config/walkTypes.ts.
--
-- TODO(supabase): before running this:
--   - Look in Table Editor for an existing `preferences` table. `create table`
--     fails if one already exists. If a teammate made one, compare its
--     columns with PreferencesRow in src/lib/db.ts instead of running this.
--   - If you change a column here, update PreferencesRow, getPreferences and
--     savePreferences in db.ts to match. Also keep the checks in step with
--     MINUTES and WALK_TYPES.
--   - Rows are never deleted. Unpaired phones and old pairings leave rows
--     behind (see item 4 in src/lib/preferences.ts). Decide whether to clean
--     them up, e.g. by deleting rows older than a few days by updated_at.

create table public.preferences (
  pair_code       text primary key,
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

-- No auth yet: open access, like the other tables. Check the policies on
-- `walks` (Authentication → Policies) and match them if they differ.
-- TODO(supabase): confirm this matches `walks`. Without a policy, RLS blocks
-- every read and write with the publishable key, and SAVE shows the
-- "Couldn't save" alert.
create policy "anon read/write preferences" on public.preferences
  for all to anon using (true) with check (true);
