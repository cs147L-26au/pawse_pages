// src/app/past-pages-list.tsx — Past Pages, RIGHT phone: every saved
// reflection that matches the filters chosen on the left phone
// (src/app/past-pages.tsx, shared through src/state/pastPages.ts).
// Tap a card to expand it (the others dim); ✎ renames it; "Open full
// reflection" shows it on its own page. Opens from the blank page when the
// left phone opens Past Pages, and goes back there on the left phone's BACK.
//
// The prototype stands in for a single-user device, so this lists every
// reflection in the database (src/lib/db.ts getPastReflections), not just
// this pairing's. Design may still change: styling is theme tokens only.

import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, ImageBackground, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DevButton } from "../components/DevButton";
import ReflectionCard, { KeepCard, ReflectionBody } from "../components/pastPages/ReflectionCard";
import Button from "../components/ui/Button";
import { FadeUp } from "../components/ui/Motion";
import { colors, space } from "../constants/theme";
import { getPastReflections, renameReflection, type PastReflection } from "../lib/db";
import { cardTitle, formatStamp, totalLabel } from "../lib/pastPagesText";
import { useSyncStatus } from "../lib/sync";
import { useText } from "../lib/textSize";
import { filtersTitle, followPastPages, sinceDate, usePastPagesFilters } from "../state/pastPages";

const PAGE_BG = require("../../assets/images/page-bg.png");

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
    getPastReflections({ since, walkType: filters.walkType === "all" ? undefined : filters.walkType })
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

  const items = load.status === "ready" ? load.items : [];
  const full = fullId ? items.find((r) => r.id === fullId) : undefined;
  const expanded = expandedId ? items.find((r) => r.id === expandedId) : undefined;

  return (
    <ImageBackground source={PAGE_BG} resizeMode="cover" style={styles.page}>
      <View style={[styles.inner, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md }]}>
        {full ? (
          // ── One reflection, full page ──
          <ScrollView contentContainerStyle={{ gap: space.md }}>
            <Text style={[text.link, { color: colors.ink }]} accessibilityRole="button" onPress={() => setFullId(null)}>
              ‹ Back to {filtersTitle(filters)}
            </Text>
            <Text style={text.title} accessibilityRole="header">{cardTitle(full)}</Text>
            <Text style={text.caption}>{formatStamp(full.created_at)}</Text>
            <ReflectionBody reflection={full} full large />
          </ScrollView>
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
                  <ReflectionCard
                    key={expanded.id}
                    reflection={expanded}
                    expanded
                    dimmed={false}
                    onPress={() => setExpandedId(null)}
                    onOpenFull={() => setFullId(expanded.id)}
                    onRename={(title) => rename(expanded.id, title)}
                  />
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
                            onPress={() => setExpandedId((id) => (id === r.id ? null : r.id))}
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

        {/* Dev-only, one phone: the filters normally show on the left phone. */}
        {__DEV__ && !peer && (
          <DevButton label="Left screen" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        )}
      </View>
    </ImageBackground>
  );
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
});
