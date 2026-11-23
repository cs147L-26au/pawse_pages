-- supabase/preferences.sql — the table behind the Preferences screen.
-- Not applied yet. To enable saving to Supabase:
--   1. Paste this file into the Supabase dashboard → SQL Editor, and run it.
--   2. Set SAVE_TO_SUPABASE = true in src/lib/preferences.ts.
-- One row per pair code (see getSyncCode() in src/lib/pairing.ts).
-- Limits match src/config/preferences.ts and src/config/walkTypes.ts.

create table public.preferences (
  pair_code       text primary key,
  ends_in_loop    boolean     not null default true,
  planned_minutes integer     not null default 15
                  check (planned_minutes between 5 and 300 and planned_minutes % 5 = 0),
  walk_type       text        not null default 'Reflective'
                  check (walk_type in ('Reflective', 'Gentle', 'Steady', 'Brisk')),
  updated_at      timestamptz not null default now()
);

alter table public.preferences enable row level security;

-- No auth yet: open access, like the other tables. Check the policies on
-- `walks` (Authentication → Policies) and match them if they differ.
create policy "anon read/write preferences" on public.preferences
  for all to anon using (true) with check (true);
