// src/state/pastPages.ts — Past Pages across the two phones.
//
//   Left phone  (src/app/past-pages.tsx):      PAST PAGES, the Date / Type
//                                              filters and BACK, over the map.
//   Right phone (src/app/past-pages-list.tsx): the reflections that match.
//
// The filters live here, shared by both screens. On one phone (dev, unpaired)
// both screens read the same store; across two phones every change is also
// sent through src/lib/sync.ts ("pages" messages), and the other phone
// applies it. Opening and closing Past Pages travel the same way:
//   openPastPages()  left: Home's Past Pages button → right: blank → list
//   closePastPages() left: BACK                     → right: list → blank

import { router } from "expo-router";
import { useSyncExternalStore } from "react";

import { WALK_TYPES, type WalkType } from "../config/walkTypes";
import { publishPages, subscribePages, type PagesMessage } from "../lib/sync";

// ── Filter options (labels shown on the buttons) ───────────────────────────
export type DateFilter = "all" | "week" | "month" | "year";
export type TypeFilter = "all" | WalkType;

export const DATE_OPTIONS: { id: DateFilter; label: string; days: number | null }[] = [
  { id: "all", label: "All", days: null },
  { id: "week", label: "Past Week", days: 7 },
  { id: "month", label: "Past Month", days: 30 },
  { id: "year", label: "Past Year", days: 365 },
];

export const TYPE_OPTIONS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "All" },
  // Walk types from Preferences; title-cased to match the Date options.
  ...WALK_TYPES.map((t) => ({ id: t.id, label: t.id })),
];

export type PastPagesFilters = { date: DateFilter; walkType: TypeFilter };
const DEFAULT_FILTERS: PastPagesFilters = { date: "all", walkType: "all" };

/** Start of the chosen date range (null = all time). */
export function sinceDate(date: DateFilter, now = Date.now()): Date | null {
  const days = DATE_OPTIONS.find((o) => o.id === date)?.days;
  return days ? new Date(now - days * 86_400_000) : null;
}

/** The right page's heading, e.g. "All Reflections", "Past Week", "Brisk · Past Month". */
export function filtersTitle({ date, walkType }: PastPagesFilters): string {
  const range = date === "all" ? null : DATE_OPTIONS.find((o) => o.id === date)!.label;
  if (walkType === "all") return range ?? "All Reflections";
  return range ? `${walkType} · ${range}` : `${walkType} Walks`;
}

// ── Store ──────────────────────────────────────────────────────────────────
let filters: PastPagesFilters = DEFAULT_FILTERS;
const listeners = new Set<() => void>();

function apply(next: PastPagesFilters) {
  if (next.date === filters.date && next.walkType === filters.walkType) return;
  filters = next;
  listeners.forEach((l) => l());
}

const isDate = (v: string): v is DateFilter => DATE_OPTIONS.some((o) => o.id === v);
const isType = (v: string): v is TypeFilter => TYPE_OPTIONS.some((o) => o.id === v);

/** Change the filters here and on the paired phone. */
export function setPastPagesFilters(change: Partial<PastPagesFilters>) {
  const next = { ...filters, ...change };
  apply(next);
  publishPages({ type: "filters", ...next });
}

/** Current filters; re-renders when they change on either phone. */
export function usePastPagesFilters(): PastPagesFilters {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      // While a Past Pages screen is showing, take filter changes from the
      // paired phone too.
      const stop = subscribePages((m) => {
        if (m.type === "filters" && isDate(m.date) && isType(m.walkType)) {
          apply({ date: m.date, walkType: m.walkType });
        }
      });
      return () => {
        listeners.delete(listener);
        stop();
      };
    },
    () => filters,
  );
}

// ── Opening and closing on both phones ─────────────────────────────────────

/** Left phone: open Past Pages here (filters reset) and on the paired phone. */
export function openPastPages() {
  apply(DEFAULT_FILTERS);
  publishPages({ type: "open" });
  router.push("/past-pages");
}

/** Left phone: BACK. Leave Past Pages here and send the paired phone back to its blank page. */
export function closePastPages() {
  publishPages({ type: "close" });
  router.back();
}

/**
 * Right phone: follow the paired phone's open / close. Call from a screen's
 * effect; returns an unsubscribe function.
 */
export function followPastPages(on: { open?: () => void; close?: () => void }): () => void {
  return subscribePages((m: PagesMessage) => {
    if (m.type === "open") {
      apply(DEFAULT_FILTERS);
      on.open?.();
    } else if (m.type === "close") {
      on.close?.();
    }
  });
}
