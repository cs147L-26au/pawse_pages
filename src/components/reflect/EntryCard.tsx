// src/components/reflect/EntryCard.tsx — a saved reflection on the right page.
// Collapsed: "ENTRY 1 · DRAWN  ✓ SAVED" + one line. Tap to expand.

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, space, text } from "../../constants/theme";
import type { Entry } from "../../state/walkSession";
import { DrawingThumb } from "./DrawPad";
import { formatClock } from "./SpeakRecorder";

export default function EntryCard({ entry, n }: { entry: Entry; n: number }) {
  const [open, setOpen] = useState(false);
  const kind = entry.mode === "draw" ? "Drawn" : "Spoken";
  const line = entry.mode === "speak"
    ? entry.transcript || `Voice note · ${formatClock(entry.durationMs ?? 0)}`
    : null;

  return (
    <Pressable
      onPress={() => setOpen((o) => !o)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`Entry ${n}, ${kind}, saved. ${line ?? "Drawing"}`}
      style={styles.card}
    >
      <View style={styles.head}>
        <Text style={[text.overline, { color: colors.ink }]}>Entry {n} · {kind}</Text>
        <View style={styles.saved}>
          <Ionicons name="checkmark-circle" size={12} color={colors.okGreen} />
          <Text style={[text.overline, { color: colors.okGreen }]}>Saved</Text>
        </View>
      </View>
      <View style={styles.body}>
        <View style={{ flex: 1 }}>
          {entry.mode === "draw"
            ? <DrawingThumb strokes={entry.strokes ?? []} height={open ? 160 : 36} />
            : <Text style={[text.excerpt, { lineHeight: 20 }]} numberOfLines={open ? undefined : 1}>{line}</Text>}
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={14} color={colors.ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.border, borderRadius: radius.control,
    paddingVertical: 10, paddingHorizontal: space.md, gap: 4,
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  saved: { flexDirection: "row", alignItems: "center", gap: 4 },
  body: { flexDirection: "row", alignItems: "center", gap: space.sm },
});
