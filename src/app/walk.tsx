// src/app/walk.tsx — LEFT screen of the booklet: live map + walk pop-ups.
// Flow (Task 1): close the book → walk → Checkpoint X (pick a letter) →
// open letter → prompt pinned while you reflect on the right page →
// CONTINUE WALKING → … → Summary.
// State lives in src/state/walkSession.tsx (shared with the right page).

import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HARDCODED_WALK } from "../config/routes";
import { LETTERS } from "../config/letters";
import { colors, space, text } from "../constants/theme";
import { formatMiles } from "../lib/geo";
import { publishSignal } from "../lib/sync";
import { useWalkTracker } from "../hooks/useWalkTracker";
import { useCountdown } from "../hooks/useCountdown";
import { useActiveEntries, useWalkSession } from "../state/walkSession";
import WalkMap from "../components/WalkMap";
import WalkFooter from "../components/WalkFooter";
import WalkSummary from "../components/WalkSummary";
import DevPageSwitch from "../components/DevPageSwitch";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import { Popup, PopupActions, PopupCard, TintNote } from "../components/ui/Popup";
import { CollectedTag, LetterCard, PromptPin } from "../components/ui/Letters";
import HowItWorksPopup from "../components/HowItWorksPopup";

export default function WalkScreen() {
  const { route, plannedMinutes, walkType } = HARDCODED_WALK;
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWalkSession();
  const activeEntries = useActiveEntries();
  const minutesLeft = useCountdown(plannedMinutes, state.startedAt);

  const { status, current, walked, distance, skipToNext } = useWalkTracker(
    route.checkpoints,
    (checkpoint, index) => dispatch({ type: "arrive", checkpointId: checkpoint.id, index }),
    state.startedAt,
  );

  const pace = walkType.toLowerCase();
  const lastId = route.checkpoints[route.checkpoints.length - 1]?.id;

  // "Not now" / "Skip this reflection": back to walking, except at the LAST
  // checkpoint, where there's nothing left to walk to, so the walk finishes
  // (same synced action as CONTINUE WALKING after the last checkpoint).
  const leaveCheckpoint = (type: "notNow" | "skipReflection") =>
    dispatch(
      state.activeCheckpoint === lastId
        ? { type: "continueWalking", isLast: true, at: Date.now() }
        : { type },
    );

  if (state.phase === "finished") {
    const minutes = Math.max(1, Math.round(((state.endedAt ?? Date.now()) - state.startedAt) / 60000));
    return (
      <WalkSummary
        pace={pace}
        placeLabel={route.start.label}
        minutes={minutes}
        reflections={state.entries.length}
        topInset={insets.top}
        onViewReflections={() => router.push("/reflect")}
        // Back to the landing page, and send the right phone back to its blank
        // page. No reset here: resetting first re-renders this screen as a fresh
        // walk during the fade (a visible flash), and GO on the landing page
        // already resets both phones for the next walk.
        onDone={() => {
          publishSignal("walkClosed");
          router.dismissTo("/landing");
        }}
      />
    );
  }

  if (status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brown} />
        <Text style={text.body}>Finding your location…</Text>
      </View>
    );
  }
  if (status === "denied" || status === "error" || !current) {
    return (
      <View style={styles.center}>
        <Text style={[text.body, { textAlign: "center" }]}>
          {status === "denied"
            ? "Location is off. Turn it on in Settings so Pawse & Pages can follow your walk."
            : "We couldn't find your location. Step outside or try again in a moment."}
        </Text>
      </View>
    );
  }

  const cp = state.activeCheckpoint as keyof typeof LETTERS | null;
  const letters = cp ? LETTERS[cp] : null;
  const top = insets.top + space.sm;
  const showPrompt = state.phase === "reflecting" && state.letter;

  return (
    <View style={styles.screen}>
      <WalkMap route={route} walked={walked} reachedCount={state.reachedCount} center={current} current={current} />

      {/* Top bar: ✕ end walk · collected tag · ? help */}
      <View style={[styles.topBar, { top }]} pointerEvents="box-none">
        <IconButton kind="close" accessibilityLabel="End walk" onPress={() => dispatch({ type: "openOverlay", overlay: "endWalk" })} />
        {state.letter && (state.phase === "letterOpen" || state.phase === "reflecting")
          ? <View style={styles.tagSlot}><CollectedTag letter={state.letter} /></View>
          : <View style={{ flex: 1 }} />}
      </View>
      {!state.letter && (
        <IconButton kind="help" accessibilityLabel="How reflecting works"
          style={[styles.help, { top: top + 64 }]}
          onPress={() => dispatch({ type: "openOverlay", overlay: "howItWorks" })} />
      )}

      {/* Prompt pinned while reflecting + CONTINUE WALKING once something is saved */}
      {showPrompt && state.letter && (
        <View style={[styles.promptArea, { bottom: 146 + insets.bottom + space.md }]}>
          <PromptPin prompt={state.letter.prompt} />
          {activeEntries.length > 0 && (
            <Button label="Continue walking" variant="dark" size="compact" style={{ alignSelf: "center" }}
              onPress={() => dispatch({ type: "continueWalking", isLast: state.activeCheckpoint === lastId, at: Date.now() })} />
          )}
        </View>
      )}

      <WalkFooter
        checkpointIds={route.checkpoints.map((c) => c.id)}
        reachedCount={state.reachedCount}
        minutesLeft={minutesLeft}
        pace={pace}
        walkedLabel={formatMiles(distance)}
        bottomInset={insets.bottom}
        onDemoSkip={state.phase === "walking" ? skipToNext : undefined}
      />

      <DevPageSwitch to="/reflect" style={{ right: space.lg, bottom: 146 + insets.bottom + space.sm }} />

      {/* ── Pop-ups ───────────────────────────────────────────── */}
      {state.phase === "intro" && (
        <Popup title="You may now close the book">
          <PopupCard>
            <Text style={text.body}>Your walk keeps recording, so you can close the book and open it anytime.</Text>
            <Text style={text.body}>Spoken directions keep playing while the book is closed.</Text>
            <TintNote>Reflect on the right at each checkpoint.</TintNote>
          </PopupCard>
          <PopupActions>
            <Button label="Okay" variant="white" size="compact" onPress={() => dispatch({ type: "dismissIntro" })} />
          </PopupActions>
        </Popup>
      )}

      {state.phase === "letters" && letters && (
        <Popup title={`Checkpoint ${cp}`} subtitle="Two letters arrived! Tap to choose.">
          {letters.map((l) => (
            <LetterCard key={l.id} letter={l} onPress={() => dispatch({ type: "chooseLetter", letter: l })} />
          ))}
          <PopupActions>
            <Text style={[text.link, { color: colors.white }]} accessibilityRole="button"
              onPress={() => leaveCheckpoint("notNow")}>Not now</Text>
          </PopupActions>
        </Popup>
      )}

      {state.phase === "letterOpen" && state.letter && (
        <Popup>
          <PopupCard>
            <Text style={[text.title, { fontSize: 22 }]}>{state.letter.title}</Text>
            <View style={styles.rule} />
            <Text style={text.body}>{state.letter.body}</Text>
            <View style={styles.rule} />
            <TintNote>{state.letter.prompt}</TintNote>
          </PopupCard>
          <PopupActions>
            <Button label="Continue" variant="white" size="compact" onPress={() => dispatch({ type: "startReflecting" })} />
            <Text style={[text.link, { color: colors.white }]} accessibilityRole="button"
              onPress={() => leaveCheckpoint("skipReflection")}>Skip this reflection</Text>
          </PopupActions>
        </Popup>
      )}

      {state.overlay === "endWalk" && (
        <Popup title="End your walk?">
          <PopupCard>
            <Text style={text.body}>
              You've walked {formatMiles(distance)} and reached {state.reachedCount} of {route.checkpoints.length} checkpoints.
              {state.entries.length > 0 ? ` Your ${state.entries.length} reflection${state.entries.length === 1 ? " is" : "s are"} already saved.` : ""}
            </Text>
            <TintNote>This walk can't be resumed.</TintNote>
          </PopupCard>
          <View style={{ gap: space.sm }}>
            <Button label="Keep walking" variant="white" size="compact" onPress={() => dispatch({ type: "closeOverlay" })} />
            <Button label="End walk" variant="outline" size="compact" onPress={() => dispatch({ type: "endWalk", at: Date.now() })} />
          </View>
        </Popup>
      )}

      {state.overlay === "howItWorks" && <HowItWorksPopup onClose={() => dispatch({ type: "closeOverlay" })} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xl, backgroundColor: colors.cream },
  topBar: { position: "absolute", left: space.lg, right: space.lg, flexDirection: "row", alignItems: "center", gap: space.md },
  tagSlot: { flex: 1 },
  help: { position: "absolute", right: space.lg },
  promptArea: { position: "absolute", left: space.lg, right: space.lg, gap: space.md },
  rule: { height: 1, backgroundColor: colors.border },
});
