// src/lib/pastPagesText.ts — names and dates on Past Pages cards. Pure (no
// React Native imports) so it can be tested with node:test.

import type { PastReflection } from "./db";

/** Database checkpoint number → letter: 1 → "A" … 4 → "D" (0 = start → ""). */
export function checkpointLetter(n: number): string {
  return n >= 1 && n <= 26 ? String.fromCharCode(64 + n) : "";
}

/**
 * The name a card shows before anyone renames it: "Near <street> <letter>"
 * from the walk's reverse-geocoded checkpoint, else "Checkpoint <letter>".
 */
export function defaultTitle(r: Pick<PastReflection, "checkpoint" | "walk">): string {
  const letter = checkpointLetter(r.checkpoint);
  const place = r.walk?.checkpoints?.[r.checkpoint - 1]?.place;
  if (place) return letter ? `Near ${place} ${letter}` : `Near ${place}`;
  return letter ? `Checkpoint ${letter}` : "Walk start";
}

/** The card's title: the user's rename, or the default place name. */
export function cardTitle(r: Pick<PastReflection, "checkpoint" | "walk" | "title">): string {
  return r.title?.trim() || defaultTitle(r);
}

/** "10/31/26, 8:24 am" in the phone's local time. */
export function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const yy = String(d.getFullYear() % 100).padStart(2, "0");
  const h = d.getHours() % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()}/${yy}, ${h}:${mm} ${d.getHours() < 12 ? "am" : "pm"}`;
}

/** "1 total", "7 total". */
export function totalLabel(n: number): string {
  return `${n} total`;
}
