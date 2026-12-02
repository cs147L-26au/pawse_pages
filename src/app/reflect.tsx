// src/app/reflect.tsx — RIGHT page of the booklet: reflecting at a checkpoint.
// Reads the same walk session as the left screen (src/state/walkSession.tsx).
// Styling follows Jia's final design system ("Reflection" components).
//
// States (Task 1 flow):
//   walking        → "How do you want to reflect?" (opens at the next checkpoint)
//   letters        → "Your page is ready" (pick a letter on the left)
//   letter / reflecting, no draft → the first entry opens straight in the
//                    Settings → "Start reflections by" mode (WRITING = draw pad,
//                    SPEAKING = recorder); later entries: "Add another reflection?"
//   drafting draw  → ENTRY n · DRAWING pad + UNDO / SAVE
//   drafting speak → ENTRY n · SPEAKING recorder + UNDO / SAVE
//   finished       → every reflection from this walk

import { useEffect, type ReactNode } from "react";
import { ImageBackground, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, space } from "../constants/theme";
import { useText } from "../lib/textSize";
import * as haptics from "../lib/haptics";
import { useSettings } from "../state/settings";
import { entryFromDraft, useActiveEntries, useWalkSession, type Draft } from "../state/walkSession";
import Button from "../components/ui/Button";
import ChoiceCards from "../components/ui/ChoiceCards";
import IconButton from "../components/ui/IconButton";
import DrawPad from "../components/reflect/DrawPad";
import SpeakRecorder from "../components/reflect/SpeakRecorder";
import EntryCard from "../components/reflect/EntryCard";
import DevPageSwitch from "../components/DevPageSwitch";
import HowItWorksPopup from "../components/HowItWorksPopup";
import { PageTurn } from "../components/ui/Motion";

const PAPER = require("../../assets/images/paper.jpg");

export default function ReflectPage() {
  const insets = useSafeAreaInsets();
  const text = useText();
  const { state, dispatch } = useWalkSession();
  const entries = useActiveEntries();
  const { phase, draft } = state;
  const atCheckpoint = phase === "letterOpen" || phase === "reflecting";
  const n = entries.length + 1;
  const { reflectStart } = useSettings();

  // First entry at a checkpoint: open it in the Settings mode, no choice step.
  const autoStart = atCheckpoint && !draft && entries.length === 0;
  useEffect(() => {
    if (autoStart) dispatch({ type: "startDraft", mode: reflectStart === "speaking" ? "speak" : "draw" });
  }, [autoStart, reflectStart, dispatch]);

  // Reflection header: pen · REFLECT · CHECKPOINT A · outlined ?
  const header = (
    <View style={styles.header}>
      <View style={styles.headerLabel}>
        <Feather name="edit-2" size={13} color={colors.ink} />
        <Text style={text.overline}>
          Reflect{state.activeCheckpoint ? ` · Checkpoint ${state.activeCheckpoint}` : ""}
        </Text>
      </View>
      <IconButton kind="helpOutline" accessibilityLabel="How reflecting works"
        onPress={() => dispatch({ type: "openOverlay", overlay: "howItWorks" })} />
    </View>
  );

  // Which "page" is showing. A new page turns in from the right (PageTurn).
  // letterOpen and reflecting count as one page, so tapping CONTINUE on the
  // left doesn't flip the page mid-drawing.
  const pageKey = [
    atCheckpoint ? "checkpoint" : phase,
    state.activeCheckpoint ?? "",
    draft ? `draft-${n}` : `entries-${entries.length}`,
  ].join(":");

  let body: ReactNode;

  if (phase === "finished") {
    body = (
      <ScrollView contentContainerStyle={{ gap: space.md }}>
        <Text style={text.title} accessibilityRole="header">Your reflections</Text>
        {state.entries.length === 0
          ? <Text style={text.bodySmall}>No reflections this walk.</Text>
          : state.entries.map((e, i) => <EntryCard key={e.id} entry={e} n={i + 1} />)}
      </ScrollView>
    );
  } else if (phase === "letters") {
    // Reflection empty state
    body = (
      <View style={styles.empty}>
        <Text style={[text.title, { textAlign: "center" }]} accessibilityRole="header">Your page is ready</Text>
        <Text style={[text.bodySmall, { textAlign: "center", fontSize: 18, lineHeight: 24 }]}>
          Pick a letter on the left. Its prompt will appear here for you to reflect on.
        </Text>
      </View>
    );
  } else if (atCheckpoint && draft) {
    body = <DraftView draft={draft} n={n} hasEarlier={entries.length > 0} />;
  } else if (atCheckpoint && entries.length > 0) {
    body = (
      <ScrollView contentContainerStyle={{ gap: space.lg }}>
        {entries.map((e, i) => <EntryCard key={e.id} entry={e} n={i + 1} />)}
        <Divider label={`Entry ${n}`} />
        <Text style={text.title} accessibilityRole="header">Add another reflection?</Text>
        <ChoiceCards size="small" onPick={(mode) => dispatch({ type: "startDraft", mode })} />
        <Text style={text.caption}>Or tap CONTINUE WALKING on the left.</Text>
      </ScrollView>
    );
  } else if (autoStart) {
    body = null; // the draft opens on the next render (no flash of the choice)
  } else {
    body = (
      <View style={{ gap: space.lg }}>
        <Text style={text.title} accessibilityRole="header">How do you want to reflect?</Text>
        <ChoiceCards disabled={!atCheckpoint} onPick={(mode) => dispatch({ type: "startDraft", mode })} />
        <Text style={text.caption}>
          {atCheckpoint
            ? "Pick one for this entry. After you save, you can switch."
            : "Your page opens at the next checkpoint."}
        </Text>
      </View>
    );
  }

  return (
    <ImageBackground source={PAPER} resizeMode="cover" style={styles.page}>
      <View style={[styles.inner, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg }]}>
        {header}
        <PageTurn pageKey={pageKey} style={{ flex: 1 }}>{body}</PageTurn>
      </View>
      <DevPageSwitch to="/walk" style={{ left: space.lg, bottom: insets.bottom + space.sm }} />
      {state.overlay === "howItWorks" && <HowItWorksPopup onClose={() => dispatch({ type: "closeOverlay" })} />}
    </ImageBackground>
  );
}

function DraftView({ draft, n, hasEarlier }: { draft: Draft; n: number; hasEarlier: boolean }) {
  const text = useText();
  const { state, dispatch } = useWalkSession();
  const entries = useActiveEntries();
  const recorded = draft.mode === "speak" && !draft.recording && (draft.durationMs > 0 || !!draft.transcript);
  const canSave = draft.mode === "draw" ? draft.strokes.length > 0 : recorded;
  const canUndo = draft.mode === "draw" ? draft.strokes.length > 0 : recorded;
  const modeLabel = draft.mode === "draw" ? "Drawing" : "Speaking";

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      {/* Earlier entries scroll in their own capped area, so however many
          there are, the pad/recorder and UNDO / SAVE stay on screen. (The pad
          stays outside the ScrollView so drawing doesn't fight scrolling.) */}
      {hasEarlier && (
        <ScrollView style={styles.earlier} contentContainerStyle={{ gap: space.md }}>
          {entries.map((e, i) => <EntryCard key={e.id} entry={e} n={i + 1} />)}
        </ScrollView>
      )}

      {hasEarlier
        ? <Divider label={`Entry ${n} · ${modeLabel}`} />
        : (
          // Entry header and drawing chip
          <View style={{ gap: space.sm }}>
            <Text style={text.overline}>Entry {n}</Text>
            <View style={styles.modeRow}>
              <View style={styles.modeChip}>
                <Text style={[text.overline, { color: colors.white, fontSize: 11 }]}>{modeLabel}</Text>
              </View>
              <Text style={text.caption}>Locked for this entry</Text>
            </View>
          </View>
        )}

      {draft.mode === "draw" ? (
        <DrawPad strokes={draft.strokes} onChange={(strokes) => dispatch({ type: "updateDraft", draft: { ...draft, strokes } })} />
      ) : (
        <View style={{ flex: 1, justifyContent: "space-between", gap: space.md }}>
          {/* Reflection content and transcript: muted hint, then your words, live */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm }}>
            <Text style={text.caption}>
              {!draft.recording && draft.transcript ? "Tap your words to fix anything." : "Your words appear as you talk."}
            </Text>
            {!!draft.transcript && (draft.recording ? (
              <Text style={[text.body, transcriptStyle(text.body)]}
                accessibilityLiveRegion="polite">{draft.transcript}</Text>
            ) : (
              // Edit the transcript once recording stops (heuristic eval: fix transcription mistakes)
              <TextInput
                value={draft.transcript}
                onChangeText={(t) => dispatch({ type: "patchDraft", mode: "speak", patch: { transcript: t } })}
                multiline
                scrollEnabled={false}
                accessibilityLabel="Edit your transcript"
                style={[text.body, transcriptStyle(text.body), { padding: 0 }]}
              />
            ))}
          </ScrollView>
          <SpeakRecorder
            transcript={draft.transcript}
            onUpdate={(patch) => dispatch({ type: "patchDraft", mode: "speak", patch })}
          />
        </View>
      )}

      {/* Undo and Save */}
      <View style={styles.actions}>
        <Button label="Undo" icon="undo" variant="rose" size="compact" disabled={!canUndo} onPress={() => dispatch({ type: "undo" })} />
        <Button label="Save" variant="dark" size="compact" disabled={!canSave}
          onPress={() => state.activeCheckpoint &&
            (haptics.saved(), dispatch({ type: "save", entry: entryFromDraft(draft, state.activeCheckpoint) }))} />
      </View>
    </View>
  );
}

/** Entry divider: hairlines flank the entry label. */
function Divider({ label }: { label: string }) {
  const text = useText();
  return (
    <View style={styles.divider} accessible accessibilityRole="header" accessibilityLabel={label}>
      <View style={styles.line} />
      <Text style={text.overline}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

// The transcript reads a little larger than body copy.
const transcriptStyle = (b: { fontSize?: number; lineHeight?: number }) => ({
  fontSize: (b.fontSize ?? 16) + 2,
  lineHeight: (b.lineHeight ?? 24) + 4,
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  inner: { flex: 1, paddingHorizontal: space.xl, gap: space.xl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLabel: { flexDirection: "row", alignItems: "center", gap: space.sm },
  empty: { flex: 1, justifyContent: "flex-start", paddingTop: 96, gap: space.sm, paddingHorizontal: space.md },
  modeRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  modeChip: { backgroundColor: colors.brown, borderRadius: radius.round, paddingVertical: 5, paddingHorizontal: 14 },
  actions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  earlier: { flexGrow: 0, maxHeight: "40%" },
  divider: { flexDirection: "row", alignItems: "center", gap: space.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});
