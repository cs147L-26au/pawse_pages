-- supabase/settings.sql — Settings → "Delete all reflections…"
-- APPLIED 2026-11-25 to the shared project (migration reflections_deleted_at).
--
-- Soft delete: the button sets deleted_at on every reflection and Past Pages
-- hides those rows (src/lib/db.ts deleteAllReflections / getPastReflections).
-- Nothing is removed, so the team's shared test data survives, and the
-- existing "prototype: anon update reflections" policy is enough (no DELETE
-- policy). To bring everything back:
--   update public.reflections set deleted_at = null;

alter table public.reflections add column if not exists deleted_at timestamptz;
create index if not exists reflections_not_deleted_idx
  on public.reflections (created_at desc) where deleted_at is null;
