// src/components/reflect/EntryCard.tsx — design system "Collapsed saved entry card":
// white card, soft outline, ENTRY 1 · DRAWN + ✓ SAVED, italic excerpt, chevron.
// Tap to expand.

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";

import { colors, radius, space, text as baseText } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import type { Entry } from "../../state/walkSession";
import { DrawingThumb } from "./DrawPad";
import { formatClock } from "./SpeakRecorder";

export function SavedBadge() {
  const text = useText();
  return (
    <View style={styles.saved}>
      <Ionicons name="checkmark-circle" size={13} color={colors.okGreen} />
      <Text style={[text.overline, { fontSize: 10 }]}>Saved</Text>
    </View>
  );
}

export default function EntryCard({ entry, n }: { entry: Entry; n: number }) {
  const text = useText();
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
        <Text style={[text.overline, { fontSize: 11 }]}>Entry {n} · {kind}</Text>
        <SavedBadge />
      </View>
      <View style={styles.body}>
        <View style={{ flex: 1 }}>
          {entry.mode === "draw"
            ? <DrawingThumb strokes={entry.strokes ?? []} height={open ? 180 : 40} />
            : <Text style={text.excerpt} numberOfLines={open ? undefined : 2}>{line}</Text>}
        </View>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={14} color={colors.gray} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white, borderRadius: radius.control, borderWidth: 1, borderColor: colors.borderSoft,
    paddingVertical: space.md, paddingHorizontal: space.md, gap: 6,
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  saved: { flexDirection: "row", alignItems: "center", gap: 4 },
  body: { flexDirection: "row", alignItems: "center", gap: space.sm },
});
