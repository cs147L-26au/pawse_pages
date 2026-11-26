// src/lib/formatTime.ts — how the app writes a number of minutes. Pure (no
// React Native imports) so it can be tested with node:test.
//
// One style everywhere: "min" and "hr", and hours from 60 minutes up:
//   45 → "45 min"   60 → "1 hr"   80 → "1 hr 20 min"
// Screens with uppercase text styles (textTransform) show "1 HR 20 MIN".

function split(totalMinutes: number): { h: number; m: number } {
  const n = Math.max(0, Math.round(totalMinutes));
  return { h: Math.floor(n / 60), m: n % 60 };
}

/** "45 min", "1 hr", "1 hr 20 min". */
export function formatMinutes(totalMinutes: number): string {
  const { h, m } = split(totalMinutes);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

/** For screen readers: "45 minutes", "1 hour", "1 hour 20 minutes". */
export function spokenMinutes(totalMinutes: number): string {
  const { h, m } = split(totalMinutes);
  const mins = `${m} minute${m === 1 ? "" : "s"}`;
  if (h === 0) return mins;
  const hrs = `${h} hour${h === 1 ? "" : "s"}`;
  return m === 0 ? hrs : `${hrs} ${mins}`;
}

/**
 * The same, split over two lines for the Preferences time box:
 *   45 → ["45", "min"]   60 → ["1", "hr"]   80 → ["1 hr", "20 min"]
 */
export function minutesLines(totalMinutes: number): [string, string] {
  const { h, m } = split(totalMinutes);
  if (h === 0) return [`${m}`, "min"];
  return m === 0 ? [`${h}`, "hr"] : [`${h} hr`, `${m} min`];
}
