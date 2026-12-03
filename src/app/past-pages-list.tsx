// src/app/past-pages-list.tsx — Past Pages, RIGHT phone: every saved
// reflection that matches the filters chosen on the left phone
// (src/app/past-pages.tsx, shared through src/state/pastPages.ts).
// Tap a card to expand it (the others dim); ✎ renames it; "Open full
// reflection" shows it on its own page; Delete hides it, with UNDO for a few
// seconds. Cards fade and slide as they open, close, and come and go. Opens from the blank page when the
// left phone opens Past Pages, and goes back there on the left phone's BACK.
//
// Only the current tester's pages: walks from this pairing since it began
// (getTesterSession in src/lib/pairing.ts), so other test runs stay hidden.
// Design may still change: styling is theme tokens only.

import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, ImageBackground, LayoutAnimation, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DevButton } from "../components/DevButton";
import ReflectionCard, { KeepCard, ReflectionBody } from "../components/pastPages/ReflectionCard";
import Button from "../components/ui/Button";
import { FadeUp } from "../components/ui/Motion";
import { colors, radius, shadow, space } from "../constants/theme";
import { deleteReflection, getPastReflections, renameReflection, restoreReflection, type PastReflection } from "../lib/db";
import { useReducedMotion } from "../lib/motion";
import { getTesterSession } from "../lib/pairing";
import { cardTitle, formatStamp, totalLabel } from "../lib/pastPagesText";
import { useSyncStatus } from "../lib/sync";
import { useText } from "../lib/textSize";
import { filtersTitle, followPastPages, sinceDate, usePastPagesFilters } from "../state/pastPages";

const PAGE_BG = require("../../assets/images/page-bg.png");
const UNDO_MS = 6000; // how long UNDO stays up after a delete

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; items: PastReflection[] };

export default function PastPagesListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const text = useText();
  const filters = usePastPagesFilters();
  const { peer } = useSyncStatus();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [fullId, setFullId] = useState<string | null>(null); // "Open full reflection"
  const [attempt, setAttempt] = useState(0); // bump to retry
  const listRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);
  const reduced = useReducedMotion();
  // Next layout change (open, close, delete, undo) eases instead of jumping.
  const smoothLayout = useCallback(() => {
    if (!reduced) LayoutAnimation.configureNext(LayoutAnimation.create(260, "easeInEaseOut", "opacity"));
  }, [reduced]);
  const toggleExpanded = (id: string) => {
    smoothLayout();
    setExpandedId((open) => (open === id ? null : id));
  };
  // The page just deleted, kept so UNDO can put it back where it was.
  const [undo, setUndo] = useState<{ item: PastReflection; index: number } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);
  // The opened tile shows at the top of the list, so scroll up to it.
  useEffect(() => {
    if (expandedId) listRef.current?.scrollTo({ y: 0, animated: true });
  }, [expandedId]);

  // Left phone pressed BACK → back to the blank page.
  useEffect(() => followPastPages({ close: () => router.dismissTo("/blank") }), [router]);

  // (Re)load whenever the filters change on either phone.
  useEffect(() => {
    let cancelled = false;
    setLoad({ status: "loading" });
    setExpandedId(null);
    setFullId(null);
    const since = sinceDate(filters.date) ?? undefined;
    getPastReflections(getTesterSession(), {
      since,
      walkType: filters.walkType === "all" ? undefined : filters.walkType,
    })
      .then((items) => !cancelled && setLoad({ status: "ready", items }))
      .catch((e) => {
        console.warn("[past pages] load failed", e);
        if (!cancelled) setLoad({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [filters.date, filters.walkType, attempt]);

  const rename = useCallback(async (id: string, title: string | null) => {
    try {
      await renameReflection(id, title);
    } catch (e) {
      console.warn("[past pages] rename failed", e);
      Alert.alert("Couldn't rename this page", "Check your internet connection and try again.");
      throw e; // keep the editor open
    }
    setLoad((l) =>
      l.status === "ready" ? { ...l, items: l.items.map((r) => (r.id === id ? { ...r, title } : r)) } : l,
    );
  }, []);

  const remove = useCallback(async (item: PastReflection) => {
    if (load.status !== "ready") return;
    const index = load.items.findIndex((r) => r.id === item.id);
    smoothLayout();
    setExpandedId(null);
    setLoad({ ...load, items: load.items.filter((r) => r.id !== item.id) });
    setUndo({ item, index });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
    try {
      await deleteReflection(item.id);
    } catch (e) {
      console.warn("[past pages] delete failed", e);
      Alert.alert("Couldn't delete this page", "Check your internet connection and try again.");
      setUndo(null);
      setLoad((l) => (l.status === "ready" ? { ...l, items: insertAt(l.items, item, index) } : l));
    }
  }, [load, smoothLayout]);

  const undoDelete = useCallback(async () => {
    if (!undo) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo(null);
    smoothLayout();
    setLoad((l) => (l.status === "ready" ? { ...l, items: insertAt(l.items, undo.item, undo.index) } : l));
    try {
      await restoreReflection(undo.item.id);
    } catch (e) {
      console.warn("[past pages] undo failed", e);
      Alert.alert("Couldn't bring this page back", "Check your internet connection and try again.");
      setLoad((l) => (l.status === "ready" ? { ...l, items: l.items.filter((r) => r.id !== undo.item.id) } : l));
    }
  }, [undo, smoothLayout]);

  const items = load.status === "ready" ? load.items : [];
  const full = fullId ? items.find((r) => r.id === fullId) : undefined;
  const expanded = expandedId ? items.find((r) => r.id === expandedId) : undefined;

  return (
    <ImageBackground source={PAGE_BG} resizeMode="cover" style={styles.page}>
      <View style={[styles.inner, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md }]}>
        {full ? (
          // ── One reflection, full page (rises in) ──
          <FadeUp key={full.id} distance={20} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ gap: space.md }}>
            <Text style={[text.link, { color: colors.ink }]} accessibilityRole="button" onPress={() => setFullId(null)}>
              ‹ Back to {filtersTitle(filters)}
            </Text>
            <Text style={text.title} accessibilityRole="header">{cardTitle(full)}</Text>
            <Text style={text.caption}>{formatStamp(full.created_at)}</Text>
            <ReflectionBody reflection={full} full large />
          </ScrollView>
          </FadeUp>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={[text.title, { flex: 1 }]} accessibilityRole="header">{filtersTitle(filters)}</Text>
              {load.status === "ready" && <Text style={text.caption}>{totalLabel(items.length)}</Text>}
            </View>

            {load.status === "loading" && <ActivityIndicator color={colors.brown} style={styles.center} />}

            {load.status === "error" && (
              <View style={[styles.center, { gap: space.md }]}>
                <Text style={[text.bodySmall, { textAlign: "center" }]}>
                  We couldn't load your pages. Check your internet connection.
                </Text>
                <Button label="Try again" variant="dark" size="compact" onPress={() => setAttempt((n) => n + 1)} />
              </View>
            )}

            {load.status === "ready" && items.length === 0 && (
              <Text style={[text.bodySmall, styles.empty]}>
                {filters.date === "all" && filters.walkType === "all"
                  ? "No reflections yet. They'll appear here after your walks."
                  : "No reflections match these filters."}
              </Text>
            )}

            {load.status === "ready" && items.length > 0 && (
              <ScrollView ref={listRef as never} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
                {/* Tapped tile opens here, full width, with rename and "Open full reflection" */}
                {expanded && (
                  // Each page you open fades and rises in
                  <FadeUp key={expanded.id} distance={16}>
                    <ReflectionCard
                      reflection={expanded}
                      expanded
                      dimmed={false}
                      onPress={() => toggleExpanded(expanded.id)}
                      onOpenFull={() => setFullId(expanded.id)}
                      onRename={(title) => rename(expanded.id, title)}
                      onDelete={() => remove(expanded)}
                    />
                  </FadeUp>
                )}
                {/* Google Keep–style grid: two columns, tiles of different heights */}
                <View style={styles.grid}>
                  {/* Cards rise in one after another (newest first), capped so long lists don't wait */}
                  {masonry(items).map((col, c) => (
                    <View key={c} style={styles.column}>
                      {col.map((r) => (
                        <FadeUp key={r.id} delay={Math.min(items.indexOf(r), 10) * 50}>
                          <KeepCard
                            reflection={r}
                            dimmed={expandedId !== null && expandedId !== r.id}
                            onPress={() => toggleExpanded(r.id)}
                          />
                        </FadeUp>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
          </>
        )}

        {/* "Page deleted · UNDO", for a few seconds after a delete */}
        {undo && (
          <FadeUp key={undo.item.id} distance={16} style={[styles.undoBar, { bottom: insets.bottom + space.lg }]}>
            <Text style={[text.body, { color: colors.white, flex: 1 }]} accessibilityLiveRegion="polite">Page deleted</Text>
            <Text style={[text.link, { color: colors.green }]} accessibilityRole="button"
              accessibilityLabel="Undo delete" onPress={undoDelete}>UNDO</Text>
          </FadeUp>
        )}

        {/* Dev-only, one phone: the filters normally show on the left phone. */}
        {__DEV__ && !peer && (
          <DevButton label="Left screen" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        )}
      </View>
    </ImageBackground>
  );
}

/** `items` with `item` put back at `index` (or at the end). */
function insertAt(items: PastReflection[], item: PastReflection, index: number): PastReflection[] {
  if (items.some((r) => r.id === item.id)) return items;
  const next = [...items];
  next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, item);
  return next;
}

/** Split into two columns, each tile going to the shorter one (rough heights). */
function masonry(items: PastReflection[]): [PastReflection[], PastReflection[]] {
  const cols: [PastReflection[], PastReflection[]] = [[], []];
  const h = [0, 0];
  for (const r of items) {
    const body = r.mode === "drawing" ? 110 : Math.min(6, Math.ceil((r.text?.length ?? 0) / 18)) * 22;
    const est = 90 + body;
    const c = h[0] <= h[1] ? 0 : 1;
    cols[c].push(r);
    h[c] += est;
  }
  return cols;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  inner: { flex: 1, paddingHorizontal: space.lg, gap: space.lg },
  header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
  list: { gap: space.lg, paddingBottom: space.lg },
  grid: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
  column: { flex: 1, gap: space.sm },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  empty: { textAlign: "center", marginTop: space.xxl },
  undoBar: {
    position: "absolute", left: space.lg, right: space.lg, flexDirection: "row", alignItems: "center", gap: space.md,
    backgroundColor: colors.brown, borderRadius: radius.control, paddingVertical: space.md, paddingHorizontal: space.lg,
    ...shadow.card,
  },
});
