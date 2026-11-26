// src/app/past-pages.tsx — Past Pages, LEFT phone: PAST PAGES over the map,
// the Date and Type filters, and BACK. The matching reflections show on the
// right phone (src/app/past-pages-list.tsx); the filters stay in step through
// src/state/pastPages.ts. Opened from Home's Past Pages button.
//
// Design (Past Pages frames) may still change: layout is kept simple here and
// all styling comes from src/constants/theme.ts.

import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CoverMap from "../components/CoverMap";
import { DevButton } from "../components/DevButton";
import FilterDropdown from "../components/pastPages/FilterDropdown";
import ActionButton from "../components/ui/ActionButton";
import { colors, space } from "../constants/theme";
import { useSyncStatus } from "../lib/sync";
import { useText } from "../lib/textSize";
import {
  closePastPages,
  DATE_OPTIONS,
  setPastPagesFilters,
  TYPE_OPTIONS,
  usePastPagesFilters,
} from "../state/pastPages";

export default function PastPagesScreen() {
  const insets = useSafeAreaInsets();
  const text = useText();
  const filters = usePastPagesFilters();
  const { peer } = useSyncStatus();
  const [open, setOpen] = useState<"date" | "type" | null>(null); // one dropdown at a time

  const toggle = (which: "date" | "type") => setOpen((o) => (o === which ? null : which));

  return (
    <View style={styles.screen}>
      <CoverMap />

      <View style={[styles.header, { paddingTop: insets.top + space.lg }]}>
        <Text style={[text.screen, styles.heading]} accessibilityRole="header">Past Pages</Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.filters} bounces={false}>
        <FilterDropdown
          label="Date"
          options={DATE_OPTIONS}
          value={filters.date}
          open={open === "date"}
          onToggle={() => toggle("date")}
          onSelect={(date) => {
            setPastPagesFilters({ date });
            setOpen(null);
          }}
        />
        <FilterDropdown
          label="Type"
          options={TYPE_OPTIONS}
          value={filters.walkType}
          open={open === "type"}
          onToggle={() => toggle("type")}
          onSelect={(walkType) => {
            setPastPagesFilters({ walkType });
            setOpen(null);
          }}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.xxl }]}>
        {/* Dev-only, one phone: the reflections normally show on the right phone. */}
        {__DEV__ && !peer && (
          <DevButton label="Right page" direction="forward" onPress={() => router.push("/past-pages-list")} />
        )}
        <ActionButton label="BACK" onPress={closePastPages} style={styles.back} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: {
    backgroundColor: colors.brown,
    alignItems: "center",
    paddingBottom: space.xl,
  },
  heading: { color: colors.white, textTransform: "uppercase", textAlign: "center" },
  filters: {
    // Filters sit in the middle two-thirds, as in the design.
    paddingHorizontal: "16%",
    paddingTop: space.xxl * 2,
    paddingBottom: space.xl,
    gap: space.lg,
  },
  footer: { alignItems: "center", gap: space.lg },
  back: { width: 128, height: 52 },
});
