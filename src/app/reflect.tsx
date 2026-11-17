// src/app/reflect.tsx — TEMPORARY PLACEHOLDER for the right screen's reflection
// screen. Replace this file with the polished Reflect screen.
//
// ── HOW TO WIRE IN THE REAL REFLECT SCREEN ──────────────────────────────────
// How you get here: the right phone sits on /blank (blank.tsx). When the paired
// left phone presses GO, blank.tsx opens this screen as /reflect?walkId=<uuid>.
//
// 1. Keep the route name `reflect` (this file), or change the pathname in
//    blank.tsx's router.push() to match your screen.
// 2. Read the walk id:   const { walkId } = useLocalSearchParams<{ walkId?: string }>();
// 3. Follow the walk live (copy the useEffect below). `walk` updates every time
//    the left phone reaches a checkpoint:
//      walk.status              "walking" | "at_checkpoint" | "finished" | "ended"
//      walk.current_checkpoint  0 = start, 1 = A, 2 = B, 3 = C, 4 = D
//      walk.checkpoints_reached 0–4
//    e.g. unlock checkpoint A's entry when walk.checkpoints_reached >= 1.
// 4. On SAVE, call saveReflection() from lib/db.ts:
//      await saveReflection({ walkId, checkpoint: 1, mode: "drawing", text });
//    checkpoint uses the same numbers (1 = A …). mode is one of
//    "text" | "photo" | "voice" | "drawing" (DRAW → "drawing", SPEAK → "voice").
//    For a drawing/photo image, upload it first with uploadReflectionImage()
//    and pass the URL it returns as imageUrl.
// 5. Extra screens (e.g. reflect-draw, reflect-speak): add a <Stack.Screen> for
//    each in app/_layout.tsx, and pass walkId along when you router.push to them.
// 6. Styling: use src/constants/theme.ts (the shared theme). There's no
//    src/theme/ folder on main, and the only fonts loaded are DM Serif Display
//    (fonts.serif), Sen (fonts.sans) and Sen Bold (fonts.sansBold), so add any
//    other font to lib/useAppFonts.ts + theme.ts first. Careful: colors.green here
//    is the LIGHT green #DEECB6; the dark olive is colors.okGreen.
// ─────────────────────────────────────────────────────────────────────────────

import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, space, text } from "../constants/theme";
import { onWalkChange, type Walk } from "../lib/db";

const LETTERS = ["Start", "A", "B", "C", "D"];

export default function ReflectPlaceholder() {
  const { walkId } = useLocalSearchParams<{ walkId?: string }>();
  const [walk, setWalk] = useState<Walk | null>(null);

  // Follow the left phone's walk live (checkpoints reached, finished, …).
  // Runs once right away with the current row, then on every update. The
  // returned function unsubscribes when the screen closes.
  useEffect(() => (walkId ? onWalkChange(walkId, setWalk) : undefined), [walkId]);

  return (
    <View style={styles.screen}>
      <Text style={text.title}>Reflection screen goes here</Text>
      <Text style={[text.body, styles.muted]}>Placeholder: shows the paired walk live.</Text>

      <View style={styles.status} accessibilityLiveRegion="polite">
        {!walkId ? (
          <Text style={text.body}>No walk id. Open this from the right screen after GO.</Text>
        ) : !walk ? (
          <Text style={text.body}>Connecting to the walk…</Text>
        ) : (
          <>
            <Text style={text.caption}>Status</Text>
            <Text style={text.statValue}>{walk.status.replace("_", " ")}</Text>
            <Text style={text.caption}>Checkpoint</Text>
            <Text style={text.statValue}>
              {LETTERS[walk.current_checkpoint] ?? walk.current_checkpoint} · {walk.checkpoints_reached} of 4
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: space.xl, gap: space.md, backgroundColor: colors.paper },
  muted: { color: colors.gray },
  status: { marginTop: space.xl, gap: space.xs },
});
