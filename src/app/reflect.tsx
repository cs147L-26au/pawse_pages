// src/app/reflect.tsx — RIGHT page of the booklet: reflecting at a checkpoint.
// Reads the same walk session as the left screen (src/state/walkSession.tsx).
//
// States (Task 1 flow):
//   walking        → "How do you want to reflect?" (opens at the next checkpoint)
//   letters        → "Your page is ready" (pick a letter on the left)
//   letter / reflecting, no draft → Draw / Speak choice (or "Add another reflection?")
//   drafting draw  → ENTRY n · DRAWING pad + UNDO / SAVE
//   drafting speak → ENTRY n · SPEAKING recorder + UNDO / SAVE
//   finished       → every reflection from this walk

import type { ReactNode } from "react";
import { ImageBackground, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, space, text } from "../constants/theme";
import { entryFromDraft, useActiveEntries, useWalkSession, type Draft } from "../state/walkSession";
import Button from "../components/ui/Button";
import ChoiceCards from "../components/ui/ChoiceCards";
import IconButton from "../components/ui/IconButton";
import DrawPad from "../components/reflect/DrawPad";
import SpeakRecorder from "../components/reflect/SpeakRecorder";
import EntryCard from "../components/reflect/EntryCard";
import DevPageSwitch from "../components/DevPageSwitch";
import HowItWorksPopup from "../components/HowItWorksPopup";

const PAGE_BG = require("../../assets/images/page-bg.png");

export default function ReflectPage() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWalkSession();
  const entries = useActiveEntries();
  const { phase, draft } = state;
  const atCheckpoint = phase === "letterOpen" || phase === "reflecting";
  const n = entries.length + 1;

  const header = (
    <View style={styles.header}>
      <View style={styles.headerLabel}>
        <Ionicons name="pencil-outline" size={11} color={colors.gray} />
        <Text style={text.overline}>
          Reflect{state.activeCheckpoint ? ` · Checkpoint ${state.activeCheckpoint}` : ""}
        </Text>
      </View>
      <IconButton kind="helpOutline" accessibilityLabel="How reflecting works"
        onPress={() => dispatch({ type: "openOverlay", overlay: "howItWorks" })} />
    </View>
  );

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
    body = (
      <View style={styles.ready}>
        <Text style={[text.title, { textAlign: "center" }]} accessibilityRole="header">Your page is ready</Text>
        <Text style={[text.body, { textAlign: "center", color: colors.gray }]}>
          Pick a letter on the left. Its prompt will appear here for you to reflect on.
        </Text>
      </View>
    );
  } else if (atCheckpoint && draft) {
    body = <DraftView draft={draft} n={n} hasEarlier={entries.length > 0} />;
  } else if (atCheckpoint && entries.length > 0) {
    body = (
      <ScrollView contentContainerStyle={{ gap: space.md }}>
        {entries.map((e, i) => <EntryCard key={e.id} entry={e} n={i + 1} />)}
        <Divider label={`Entry ${n}`} />
        <Text style={text.title} accessibilityRole="header">Add another reflection?</Text>
        <ChoiceCards size="small" onPick={(mode) => dispatch({ type: "startDraft", mode })} />
        <Text style={text.caption}>Or tap CONTINUE WALKING on the left.</Text>
      </ScrollView>
    );
  } else {
    body = (
      <View style={{ gap: space.md }}>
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
    <ImageBackground source={PAGE_BG} resizeMode="cover" style={styles.page}>
      <View style={[styles.inner, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg }]}>
        {header}
        <View style={{ flex: 1 }}>{body}</View>
      </View>
      <DevPageSwitch to="/walk" style={{ left: space.lg, bottom: insets.bottom + space.sm }} />
      {state.overlay === "howItWorks" && <HowItWorksPopup onClose={() => dispatch({ type: "closeOverlay" })} />}
    </ImageBackground>
  );
}

function DraftView({ draft, n, hasEarlier }: { draft: Draft; n: number; hasEarlier: boolean }) {
  const { state, dispatch } = useWalkSession();
  const entries = useActiveEntries();
  const canSave = draft.mode === "draw" ? draft.strokes.length > 0 : !draft.recording && draft.durationMs > 0;
  const canUndo = draft.mode === "draw" ? draft.strokes.length > 0 : !draft.recording && draft.durationMs > 0;

  return (
    <View style={{ flex: 1, gap: space.md }}>
      {/* Earlier entries scroll in their own capped area, so however many
          there are, the pad/recorder and UNDO / SAVE stay on screen. (The pad
          stays outside the ScrollView so drawing doesn't fight scrolling.) */}
      {hasEarlier && (
        <ScrollView style={styles.earlier} contentContainerStyle={{ gap: space.md }}>
          {entries.map((e, i) => <EntryCard key={e.id} entry={e} n={i + 1} />)}
        </ScrollView>
      )}
      {hasEarlier
        ? <Divider label={`Entry ${n} · ${draft.mode === "draw" ? "Drawing" : "Speaking"}`} />
        : (
          <View style={{ gap: space.sm }}>
            <Text style={text.overline}>Entry {n}</Text>
            <View style={styles.modeRow}>
              <View style={styles.modePill}>
                <Ionicons name={draft.mode === "draw" ? "pencil-outline" : "mic-outline"} size={10} color={colors.white} />
                <Text style={[text.overline, { color: colors.white }]}>{draft.mode === "draw" ? "Drawing" : "Speaking"}</Text>
              </View>
              <Text style={text.caption}>Locked for this entry</Text>
            </View>
          </View>
        )}

      {draft.mode === "draw" ? (
        <DrawPad strokes={draft.strokes} onChange={(strokes) => dispatch({ type: "updateDraft", draft: { ...draft, strokes } })} />
      ) : (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <View style={{ gap: space.sm }}>
            <Text style={text.caption}>Your words appear as you talk.</Text>
            {/* TODO(whisper): live transcript goes here */}
            <Text style={[text.body, { color: colors.gray }]}>
              {draft.durationMs > 0 && !draft.recording ? "Voice note recorded. Transcripts arrive in Sprint 2." : " "}
            </Text>
          </View>
          <SpeakRecorder onUpdate={(u) => dispatch({ type: "updateDraft", draft: { ...draft, ...u } })} />
        </View>
      )}

      <View style={styles.actions}>
        <Button label="Undo" icon="undo" variant="rose" size="compact" disabled={!canUndo} onPress={() => dispatch({ type: "undo" })} />
        <Button label="Save" variant="dark" size="compact" disabled={!canSave} onPress={() => state.activeCheckpoint &&
          dispatch({ type: "save", entry: entryFromDraft(draft, state.activeCheckpoint) })} />
      </View>
    </View>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <View style={styles.divider} accessible accessibilityLabel={label}>
      <View style={styles.line} />
      <Text style={text.overline}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  inner: { flex: 1, paddingHorizontal: space.xl, gap: space.lg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  ready: { flex: 1, justifyContent: "flex-start", paddingTop: 80, gap: space.sm, paddingHorizontal: space.lg },
  modeRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  modePill: {
    flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.brown,
    borderRadius: radius.round, paddingVertical: 5, paddingHorizontal: 10,
  },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  earlier: { flexGrow: 0, maxHeight: "40%" },
  divider: { flexDirection: "row", alignItems: "center", gap: space.sm },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});
