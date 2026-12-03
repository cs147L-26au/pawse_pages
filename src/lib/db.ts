import { DEFAULT_PREFERENCES, type Preferences } from "../config/preferences";
import { isWalkType } from "../config/walkTypes";
import { supabase } from "./supabase";

// ---------- Types ----------

export type WalkStatus = "walking" | "at_checkpoint" | "finished" | "ended";
export type ReflectionMode = "text" | "photo" | "voice" | "drawing";

export type PathPoint = { lat: number; lng: number; t?: number };

/**
 * A planned checkpoint, as stored in walks.checkpoints (in walk order).
 * `place` is the nearest street from reverse geocoding (null until looked up,
 * or if the lookup failed); Past Pages names cards from it.
 */
export type WalkCheckpoint = { id: string; lat: number; lng: number; place: string | null };

/** One finger stroke of a drawing, as an SVG path (same shape as walkSession's Stroke). */
export type StoredStroke = { d: string };

export type Walk = {
  id: string;
  status: WalkStatus;
  current_checkpoint: number;
  checkpoints_reached: number;
  chosen_letter: string | null;
  distance_m: number;
  planned_minutes: number | null;
  walk_type: string | null;
  path: PathPoint[];
  /** 4-digit code that links the left phone's walk to the right phone. */
  pair_code: string | null;
  /** Planned checkpoints (walks built from Preferences); [] for older walks. */
  checkpoints: WalkCheckpoint[];
  started_at: string;
  ended_at: string | null;
};

export type Reflection = {
  id: string;
  walk_id: string;
  checkpoint: number;
  mode: ReflectionMode;
  text: string | null;
  image_url: string | null;
  /** Drawings: the strokes (null for other modes and for drawings saved before 2026-11-24). */
  strokes: StoredStroke[] | null;
  /** Past Pages rename; null = use the default place name. */
  title: string | null;
  /** Settings → Delete all reflections; hidden from Past Pages when set. */
  deleted_at: string | null;
  created_at: string;
};

/** What the GO screen passes in. Everything else gets a default value. */
export type WalkSettings = {
  plannedMinutes?: number;
  walkType?: string;
  chosenLetter?: string;
  path?: PathPoint[];
  /** The right phone's pair code, so that phone can follow this walk. */
  pairCode?: string;
  /** Planned checkpoints, in walk order. */
  checkpoints?: WalkCheckpoint[];
};

/** Fields the map screen is allowed to change. */
export type WalkChanges = Partial<
  Pick<
    Walk,
    | "status"
    | "current_checkpoint"
    | "checkpoints_reached"
    | "distance_m"
    | "path"
    | "checkpoints"
    | "ended_at"
  >
>;

// ---------- Walks ----------

/** GO screen: create a new walk and return its id. */
export async function createWalk(settings: WalkSettings = {}): Promise<string> {
  const { data, error } = await supabase
    .from("walks")
    .insert({
      planned_minutes: settings.plannedMinutes ?? null,
      walk_type: settings.walkType ?? null,
      chosen_letter: settings.chosenLetter ?? null,
      path: settings.path ?? [],
      pair_code: settings.pairCode ?? null,
      checkpoints: settings.checkpoints ?? [],
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id;
}

/**
 * Map screen: update status, checkpoint, distance, etc.
 * If status becomes "finished" or "ended" and you don't pass ended_at, it is set to now.
 */
export async function updateWalk(walkId: string, changes: WalkChanges): Promise<Walk> {
  const patch: WalkChanges = { ...changes };
  if (
    (patch.status === "finished" || patch.status === "ended") &&
    patch.ended_at === undefined
  ) {
    patch.ended_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from("walks")
    .update(patch)
    .eq("id", walkId)
    .select()
    .single();

  if (error) throw error;
  return data as Walk;
}

/** Load one walk by id. */
export async function getWalk(walkId: string): Promise<Walk | null> {
  const { data, error } = await supabase
    .from("walks")
    .select()
    .eq("id", walkId)
    .maybeSingle();

  if (error) throw error;
  return data as Walk | null;
}

/**
 * Right screen: find the most recent walk (any status, so the screen can still
 * show a just-finished walk). Check `walk.status` to see if it's still going.
 */
export async function getLatestWalk(): Promise<Walk | null> {
  const { data, error } = await supabase
    .from("walks")
    .select()
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as Walk | null;
}

/**
 * Reflect screen: get called with the latest row every time this walk changes.
 * It's also called once with the current row as soon as the listener connects,
 * so updates made while it was still connecting aren't missed.
 * Returns an unsubscribe function. Call it in your useEffect cleanup:
 *
 *   useEffect(() => onWalkChange(walkId, setWalk), [walkId]);
 */
export function onWalkChange(
  walkId: string,
  callback: (walk: Walk) => void
): () => void {
  let active = true;

  const channel = supabase
    .channel(`walk-${walkId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "walks", filter: `id=eq.${walkId}` },
      (payload) => {
        if (active) callback(payload.new as Walk);
      }
    )
    .subscribe(async (status, err) => {
      if (status === "SUBSCRIBED") {
        const walk = await getWalk(walkId).catch(() => null);
        if (active && walk) callback(walk);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn(`onWalkChange(${walkId}) ${status}`, err?.message ?? "");
      }
    });

  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}

/**
 * Right screen (blank page): get called when the paired left phone presses GO,
 * i.e. a new walk is created with this `pairCode`. Only walks created after the
 * listener connects are reported. Returns an unsubscribe function:
 *
 *   useEffect(() => onNewWalk(pairCode, (walk) => router.push(...)), [pairCode]);
 */
export function onNewWalk(pairCode: string, callback: (walk: Walk) => void): () => void {
  let active = true;

  const channel = supabase
    .channel(`new-walks-${pairCode}-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "walks", filter: `pair_code=eq.${pairCode}` },
      (payload) => {
        if (active) callback(payload.new as Walk);
      }
    )
    .subscribe((status, err) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn(`onNewWalk ${status}`, err?.message ?? "");
      }
    });

  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}

// ---------- Reflections ----------

/**
 * Reflect screen: save an entry for a checkpoint.
 * `checkpoint` is a number: 1 = A, 2 = B, 3 = C, 4 = D (same as
 * walk.current_checkpoint). Drawing → mode "drawing", speaking → mode "voice".
 *
 *   await saveReflection({ walkId, checkpoint: 1, mode: "voice", text: transcript });
 */
export async function saveReflection(params: {
  walkId: string;
  checkpoint: number;
  mode: ReflectionMode;
  text?: string;
  imageUrl?: string;
  strokes?: StoredStroke[];
}): Promise<Reflection> {
  const { data, error } = await supabase
    .from("reflections")
    .insert({
      walk_id: params.walkId,
      checkpoint: params.checkpoint,
      mode: params.mode,
      text: params.text ?? null,
      image_url: params.imageUrl ?? null,
      strokes: params.strokes ?? null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Reflection;
}

/** All reflections for a walk, in checkpoint order (e.g. for a summary screen). */
export async function getReflections(walkId: string): Promise<Reflection[]> {
  const { data, error } = await supabase
    .from("reflections")
    .select()
    .eq("walk_id", walkId)
    .order("checkpoint", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Reflection[];
}

/** A reflection plus the walk it came from (for Past Pages). */
export type PastReflection = Reflection & {
  walk: Pick<Walk, "walk_type" | "checkpoints" | "started_at"> | null;
};

/** One tester's walks: this pair code, started since the pairing began (getTesterSession in lib/pairing.ts). */
export type TesterSession = { pairCode: string; since: Date };

/**
 * Past Pages: the tester's reflections with something to show, newest first.
 * Only walks from this tester's session, so other test runs don't show up.
 * Skips empty rows: spoken reflections with no transcript, and drawings saved
 * before strokes were stored (2026-11-24).
 * Optional filters: only since `since`, only walks of type `walkType`.
 */
export async function getPastReflections(
  session: TesterSession,
  filters: { since?: Date; walkType?: string } = {},
): Promise<PastReflection[]> {
  // `walks!inner` so rows whose walk doesn't match the filters drop out.
  let query = supabase
    .from("reflections")
    .select("*, walk:walks!inner(walk_type, checkpoints, started_at)")
    .eq("walk.pair_code", session.pairCode)
    .gte("walk.started_at", session.since.toISOString())
    .or("strokes.not.is.null,text.neq.")
    .is("deleted_at", null) // Settings → Delete all reflections hides them
    .order("created_at", { ascending: false })
    .limit(200);
  if (filters.since) query = query.gte("created_at", filters.since.toISOString());
  if (filters.walkType) query = query.eq("walk.walk_type", filters.walkType);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as PastReflection[];
}

/** Past Pages rename. Pass null to go back to the default place name. */
export async function renameReflection(reflectionId: string, title: string | null): Promise<void> {
  const { error } = await supabase.from("reflections").update({ title }).eq("id", reflectionId);
  if (error) throw error;
}

/**
 * Past Pages → Delete this page. Hides it (sets deleted_at), like Settings →
 * Delete all, so restoreReflection can bring it back (UNDO).
 */
export async function deleteReflection(reflectionId: string): Promise<void> {
  const { error } = await supabase
    .from("reflections")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", reflectionId);
  if (error) throw error;
}

/** UNDO for deleteReflection. */
export async function restoreReflection(reflectionId: string): Promise<void> {
  const { error } = await supabase.from("reflections").update({ deleted_at: null }).eq("id", reflectionId);
  if (error) throw error;
}

/**
 * Settings → "Delete all reflections…". Hides the tester's reflections (sets
 * deleted_at) rather than removing rows, so the shared prototype database
 * keeps its data and needs no DELETE policy (see supabase/settings.sql).
 * Other testers' pages are untouched. Returns how many were hidden.
 */
export async function deleteAllReflections(session: TesterSession): Promise<number> {
  // An update can't filter on the joined walk, so look up the walks first.
  const walks = await supabase
    .from("walks")
    .select("id")
    .eq("pair_code", session.pairCode)
    .gte("started_at", session.since.toISOString());
  if (walks.error) throw walks.error;
  const walkIds = (walks.data ?? []).map((w) => w.id as string);
  if (walkIds.length === 0) return 0;

  const { data, error } = await supabase
    .from("reflections")
    .update({ deleted_at: new Date().toISOString() })
    .in("walk_id", walkIds)
    .is("deleted_at", null)
    .select("id");
  if (error) throw error;
  return data?.length ?? 0;
}

/**
 * Upload a local photo (e.g. a URI from expo-image-picker or expo-camera) and
 * return a public URL you can pass to saveReflection as imageUrl.
 */
export async function uploadReflectionImage(
  walkId: string,
  checkpoint: number,
  localUri: string
): Promise<string> {
  const ext = (localUri.split(".").pop() || "jpg").split("?")[0].toLowerCase();
  const contentType = ext === "png" ? "image/png" : "image/jpeg";
  const path = `${walkId}/${checkpoint}-${Date.now()}.${ext}`;

  const body = await (await fetch(localUri)).arrayBuffer();

  const { error } = await supabase.storage
    .from("reflection-images")
    .upload(path, body, { contentType });
  if (error) throw error;

  return supabase.storage.from("reflection-images").getPublicUrl(path).data.publicUrl;
}

// ---------- Preferences ----------
// Table created by supabase/preferences.sql (applied 2026-11-24). Screens go
// through src/lib/preferences.ts (timeouts, stale rows), never these directly.
// PreferencesRow is written by hand and was checked against the real table.
// If you change a column, update the SQL, PreferencesRow, getPreferences and
// savePreferences together (a mismatch only shows up at runtime).

type PreferencesRow = {
  pair_code: string;
  ends_in_loop: boolean;
  planned_minutes: number;
  walk_type: string;
  end_lat: number | null;
  end_lng: number | null;
  updated_at: string;
};

/**
 * Preferences screen: the saved choices for this pair code, or null if none.
 * With `newerThan`, rows last saved before then count as none (stale pairings).
 */
export async function getPreferences(pairCode: string, newerThan?: Date): Promise<Preferences | null> {
  let query = supabase.from("preferences").select().eq("pair_code", pairCode);
  if (newerThan) query = query.gte("updated_at", newerThan.toISOString());
  const { data, error } = await query.maybeSingle();

  if (error) throw error;
  if (!data) return null;
  const row = data as PreferencesRow;
  return {
    endsInLoop: row.ends_in_loop,
    plannedMinutes: row.planned_minutes,
    walkType: isWalkType(row.walk_type) ? row.walk_type : DEFAULT_PREFERENCES.walkType,
    end:
      typeof row.end_lat === "number" && typeof row.end_lng === "number"
        ? { latitude: row.end_lat, longitude: row.end_lng }
        : null,
  };
}

/** Preferences screen SAVE: create or replace this pair code's row. */
export async function savePreferences(pairCode: string, prefs: Preferences): Promise<void> {
  const row: PreferencesRow = {
    pair_code: pairCode,
    ends_in_loop: prefs.endsInLoop,
    planned_minutes: prefs.plannedMinutes,
    walk_type: prefs.walkType,
    end_lat: prefs.end?.latitude ?? null,
    end_lng: prefs.end?.longitude ?? null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("preferences").upsert(row, { onConflict: "pair_code" });
  if (error) throw error;
}
