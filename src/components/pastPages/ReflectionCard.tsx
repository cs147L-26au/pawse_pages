// src/components/pastPages/ReflectionCard.tsx — one reflection on the Past
// Pages list (right phone). Three looks, as in the design frames:
//   collapsed  title, 3 lines of the reflection, date        (tap → expanded)
//   expanded   outlined; full text or drawing, ✎ rename and 🗑 delete (top
//              right; the list offers UNDO), "Open full reflection"
//   editing    title field, "Location name: …", "Use default location name",
//              SAVE / CANCEL
// While one card is expanded the others are dimmed. Styling: theme tokens only
// (colors.clay = "Past Pages editor outline", radius.control = saved cards).

import { Feather } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, fonts, opacity, radius, shadow, space } from "../../constants/theme";
import type { PastReflection } from "../../lib/db";
import { cardTitle, checkpointLetter, defaultTitle, formatStamp } from "../../lib/pastPagesText";
import { appleSpring, useReducedMotion } from "../../lib/motion";
import { useText } from "../../lib/textSize";
import { DrawingThumb } from "../reflect/DrawPad";
import Button from "../ui/Button";

type Props = {
  reflection: PastReflection;
  expanded: boolean;
  dimmed: boolean;
  onPress: () => void;
  onOpenFull: () => void;
  /** Save a rename: the new title, or null to go back to the default name. */
  onRename: (title: string | null) => Promise<void>;
  /** Delete this page (the list offers UNDO). */
  onDelete?: () => void;
};

export default function ReflectionCard({ reflection: r, expanded, dimmed, onPress, onOpenFull, onRename, onDelete }: Props) {
  const text = useText();
  const [editing, setEditing] = useState(false);
  const title = cardTitle(r);

  if (editing) {
    return (
      <TitleEditor
        initial={r.title ?? ""}
        placeName={defaultTitle(r)}
        onCancel={() => setEditing(false)}
        onSave={async (next) => {
          await onRename(next);
          setEditing(false);
        }}
      />
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`${title}, ${formatStamp(r.created_at)}`}
      accessibilityHint={expanded ? "Collapses this reflection" : "Shows the whole reflection"}
      style={[styles.card, expanded && styles.cardOpen, dimmed && styles.dimmed]}
    >
      <View style={styles.titleRow}>
        <Text style={[text.letterTitle, styles.title]}>{title}</Text>
        {expanded && (
          <View style={styles.topIcons}>
            <Pressable
              onPress={() => setEditing(true)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`Rename ${title}`}
            >
              <Feather name="edit-2" size={20} color={colors.ink} />
            </Pressable>
            {onDelete && (
              <Pressable
                onPress={onDelete}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${title}`}
                accessibilityHint="You can undo this"
              >
                <Feather name="trash-2" size={20} color={colors.ink} />
              </Pressable>
            )}
          </View>
        )}
      </View>

      <ReflectionBody reflection={r} full={expanded} />

      <Text style={text.caption}>{formatStamp(r.created_at)}</Text>
      {expanded && (
        <Text style={[text.link, { color: colors.ink }]} accessibilityRole="button" onPress={onOpenFull}>
          Open full reflection
        </Text>
      )}
    </Pressable>
  );
}

/** Google Keep–style tile for the two-column grid: tinted by walk type,
 *  checkpoint seal, the card's title, a few lines (or the drawing), the date.
 *  Same fonts as the list card (letter titles in DM Serif, body in Source
 *  Serif, captions in Sen). Tap → the full card above the grid. */
export function KeepCard({ reflection: r, dimmed, onPress }: { reflection: PastReflection; dimmed: boolean; onPress: () => void }) {
  const text = useText();
  const title = cardTitle(r);
  const letter = checkpointLetter(r.checkpoint);
  const drawing = r.mode === "drawing";
  const walkType = r.walk?.walk_type ?? null;

  // Dim and undim smoothly (while another page is open above the grid).
  const reduced = useReducedMotion();
  const fade = useRef(new Animated.Value(dimmed ? opacity.dimmed : 1)).current;
  useEffect(() => {
    const to = dimmed ? opacity.dimmed : 1;
    if (reduced) { fade.setValue(to); return; }
    Animated.spring(fade, { toValue: to, ...appleSpring.smooth, useNativeDriver: true }).start();
  }, [dimmed, reduced, fade]);

  return (
    <Animated.View style={{ opacity: fade }}>
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatStamp(r.created_at)}`}
      accessibilityHint="Opens this reflection"
      style={({ pressed }) => [styles.keep, { backgroundColor: drawing ? colors.white : tintFor(walkType) }, drawing && styles.keepDrawing, pressed && styles.keepPressed]}
    >
      <View style={styles.keepTop}>
        <Text style={[text.overline, styles.keepType]} numberOfLines={1}>{(walkType ?? "Walk").toUpperCase()}</Text>
        {!!letter && <View style={styles.seal}><Text style={styles.sealText}>{letter}</Text></View>}
      </View>
      <Text style={text.cardTitle} numberOfLines={3}>{title}</Text>
      {drawing
        ? <DrawingThumb strokes={r.strokes ?? []} height={96} />
        : <Text style={text.bodySmall} numberOfLines={6}>{r.text}</Text>}
      <View style={styles.keepBottom}>
        <Text style={text.caption} numberOfLines={1}>{formatStamp(r.created_at).split(",")[0]}</Text>
        <Feather name={drawing ? "edit-2" : "mic"} size={13} color={colors.gray} />
      </View>
    </Pressable>
    </Animated.View>
  );
}

/** Card tint by walk type (design-system surfaces). */
function tintFor(walkType: string | null): string {
  switch (walkType) {
    case "Reflective": return colors.green;
    case "Steady": return colors.creek;
    case "Gentle": return colors.sand;
    case "Brisk": return colors.tint;
    default: return colors.cream;
  }
}

/** The reflection itself: transcript / text, or the drawing. */
export function ReflectionBody({ reflection: r, full, large }: { reflection: PastReflection; full: boolean; large?: boolean }) {
  const text = useText();
  if (r.mode === "drawing") {
    return <DrawingThumb strokes={r.strokes ?? []} height={large ? 360 : full ? 220 : 72} />;
  }
  return (
    <Text style={text.body} numberOfLines={full ? undefined : 3}>
      {r.text}
    </Text>
  );
}

function TitleEditor({
  initial, placeName, onCancel, onSave,
}: {
  initial: string;
  placeName: string;
  onCancel: () => void;
  onSave: (title: string | null) => Promise<void>;
}) {
  const text = useText();
  const [value, setValue] = useState(initial || placeName);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const trimmed = value.trim();
    setSaving(true);
    try {
      // Empty, or the same as the place name → no custom title.
      await onSave(trimmed && trimmed !== placeName ? trimmed : null);
    } catch {
      setSaving(false); // the list shows the error
    }
  };

  return (
    <View style={[styles.card, styles.cardOpen]}>
      <TextInput
        value={value}
        onChangeText={setValue}
        autoFocus
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={save}
        accessibilityLabel="Reflection name"
        style={[text.letterTitle, styles.input]}
        selectionColor={colors.brown}
      />
      <View style={{ gap: space.xs }}>
        <Text style={text.caption}>Location name: {placeName}</Text>
        <Text style={[text.link, { color: colors.ink }]} accessibilityRole="button" onPress={() => setValue(placeName)}>
          Use default location name
        </Text>
      </View>
      <View style={styles.editActions}>
        <Button label="Save" variant="dark" size="compact" onPress={save} disabled={saving} />
        <Button label="Cancel" variant="white" size="compact" onPress={onCancel} disabled={saving}
          style={{ borderColor: colors.brown }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: space.lg,
    gap: space.sm,
    ...shadow.card,
  },
  cardOpen: { borderColor: colors.clay },
  dimmed: { opacity: opacity.dimmed },
  topIcons: { flexDirection: "row", alignItems: "center", gap: space.lg },
  keepPressed: { transform: [{ scale: 0.98 }] },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: space.sm },
  title: { flex: 1 },
  input: {
    borderWidth: 1,
    borderColor: colors.clay,
    borderRadius: radius.control,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  editActions: { flexDirection: "row", gap: space.sm, marginTop: space.xs },
  keep: { borderRadius: radius.card, padding: space.md, gap: space.sm, ...shadow.card },
  keepDrawing: { borderWidth: 1, borderColor: colors.borderSoft },
  keepTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.xs },
  keepType: { flex: 1, fontSize: 10, color: colors.brown },
  keepBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  seal: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.sealRed, alignItems: "center", justifyContent: "center" },
  sealText: { fontFamily: fonts.serif, fontSize: 12, color: colors.white },
});
