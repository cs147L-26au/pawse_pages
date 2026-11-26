// src/app/walk.tsx — LEFT screen of the booklet: live map + walk pop-ups.
// Flow (Task 1): close the book → walk → Checkpoint X (pick a letter) →
// open letter → prompt pinned while you reflect on the right page →
// CONTINUE WALKING → … → Summary pop-up.
// State lives in src/state/walkSession.tsx (shared with the right page).
// Styling follows Jia's final design system (src/constants/theme.ts).

import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, Vibration, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { demoRouteAround, HARDCODED_WALK, isUnsetRoute, type LatLng } from "../config/routes";
import { LETTERS } from "../config/letters";
import { colors, size, space } from "../constants/theme";
import { useText } from "../lib/textSize";
import { useWalkingRoute } from "../lib/walkingRoute";
import { getPlannedWalk } from "../lib/walkPlan";
import { formatDistance } from "../lib/geo";
import { getSettings, useSettings } from "../state/settings";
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
import { Hairline, Popup, PopupActions, PopupCard, TintNote } from "../components/ui/Popup";
import { CollectedTag, LetterCard, PromptPin } from "../components/ui/Letters";
import HowItWorksPopup from "../components/HowItWorksPopup";

export default function WalkScreen() {
  // The walk GO planned from the saved Preferences (src/lib/walkPlan.ts):
  // route, path, time and walk type. Read once, when the screen opens. No
  // plan (GO fell back to the test route) → HARDCODED_WALK, as before.
  const [plan] = useState(getPlannedWalk);
  const { route: baseRoute, plannedMinutes, walkType } = plan ?? HARDCODED_WALK;
  const insets = useSafeAreaInsets();
  const text = useText();
  const { state, dispatch } = useWalkSession();
  const activeEntries = useActiveEntries();
  const minutesLeft = useCountdown(plannedMinutes, state.startedAt);
  const settings = useSettings();
  // Starts from Settings → Spoken directions. TODO(sprint 2): expo-speech directions
  const [audioOn, setAudioOn] = useState(() => getSettings().spokenDirections);

  // Real coordinates not filled in yet → demo route around where you start.
  const [demoStart, setDemoStart] = useState<LatLng | null>(null);
  const unset = !plan && isUnsetRoute(baseRoute);
  const plannedRoute = useMemo(
    () => (unset && demoStart ? demoRouteAround(demoStart, baseRoute) : baseRoute),
    [unset, baseRoute, demoStart],
  );
  // Walking directions along real paths (external API), pins snapped onto
  // paths. A planned walk already has its path (its checkpoints sit on it).
  const walking = useWalkingRoute(plan || (unset && !demoStart) ? null : plannedRoute);
  const route = plan?.route ?? walking?.route ?? plannedRoute;
  const path = plan?.path ?? walking?.path;

  const { status, current, walked, distance, skipToNext } = useWalkTracker(
    route.checkpoints,
    (checkpoint, index) => {
      if (getSettings().buzzAtCheckpoints) Vibration.vibrate(); // Settings → Buzz at checkpoints
      dispatch({ type: "arrive", checkpointId: checkpoint.id, index });
    },
    state.startedAt,
  );

  useEffect(() => {
    if (current && !demoStart && unset) setDemoStart(current);
  }, [current, demoStart, unset]);

  const pace = walkType.toLowerCase();
  const lastId = route.checkpoints[route.checkpoints.length - 1]?.id;
  const footerSpace = size.footerHeight + insets.bottom;

  // "Not now" / "Skip this reflection": back to walking, except at the LAST
  // checkpoint, where there's nothing left to walk to, so the walk finishes
  // (same synced action as CONTINUE WALKING after the last checkpoint).
  const leaveCheckpoint = (type: "notNow" | "skipReflection") =>
    dispatch(
      state.activeCheckpoint === lastId
        ? { type: "continueWalking", isLast: true, at: Date.now() }
        : { type },
    );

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
  const finished = state.phase === "finished";
  const showPrompt = state.phase === "reflecting" && state.letter;
  const showTag = state.letter && (state.phase === "letterOpen" || state.phase === "reflecting");

  return (
    <View style={styles.screen}>
      <WalkMap route={route} path={path} walked={walked} reachedCount={state.reachedCount} center={current} current={current} />

      {/* Top-left: ✕ end walk (63 at walk start, 56 in progress) + collected tag */}
      {!finished && (
        <View style={[styles.topBar, { top }]} pointerEvents="box-none">
          <IconButton kind="close" large={state.phase === "intro"} accessibilityLabel="End walk"
            onPress={() => dispatch({ type: "openOverlay", overlay: "endWalk" })} />
          {showTag && state.letter && <CollectedTag letter={state.letter} />}
        </View>
      )}

      {/* Top-right: audio + map help (hidden while a letter is open, as in the flow) */}
      {!finished && !showTag && (
        <View style={[styles.rightControls, { top }]} pointerEvents="box-none">
          <IconButton kind="audio" on={audioOn} accessibilityLabel="Spoken directions"
            onPress={() => setAudioOn((on) => !on)} />
          <IconButton kind="help" accessibilityLabel="How reflecting works"
            onPress={() => dispatch({ type: "openOverlay", overlay: "howItWorks" })} />
        </View>
      )}

      {/* Prompt pinned while reflecting + CONTINUE WALKING once something is saved */}
      {showPrompt && state.letter && (
        <View style={[styles.promptArea, { bottom: footerSpace + space.lg }]}>
          <PromptPin prompt={state.letter.prompt} />
          {activeEntries.length > 0 ? (
            <Button label="Continue walking" variant="dark" size="compact"
              onPress={() => dispatch({ type: "continueWalking", isLast: state.activeCheckpoint === lastId, at: Date.now() })} />
          ) : (
            // Nothing saved here yet: you can still trade for the other letter.
            <Text style={[text.link, styles.mapLink]} accessibilityRole="button"
              onPress={() => dispatch({ type: "backToLetters" })}>Pick the other letter</Text>
          )}
        </View>
      )}

      <WalkFooter
        checkpointIds={route.checkpoints.map((c) => c.id)}
        reachedCount={state.reachedCount}
        minutesLeft={minutesLeft}
        pace={pace}
        walkedLabel={formatDistance(distance, settings.distance)}
        bottomInset={insets.bottom}
        onDemoSkip={state.phase === "walking" ? skipToNext : undefined}
      />

      <DevPageSwitch to="/reflect" style={{ right: space.lg, bottom: footerSpace + space.sm }} />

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
            <Text style={text.letterTitle} accessibilityRole="header">{state.letter.title}</Text>
            <Hairline />
            <Text style={text.body}>{state.letter.body}</Text>
            <Hairline />
            <TintNote>{state.letter.prompt}</TintNote>
          </PopupCard>
          <PopupActions>
            <Button label="Continue" variant="white" size="compact" onPress={() => dispatch({ type: "startReflecting" })} />
            <Text style={[text.link, { color: colors.white }]} accessibilityRole="button"
              onPress={() => dispatch({ type: "backToLetters" })}>‹ Back to both letters</Text>
            <Text style={[text.link, { color: colors.white }]} accessibilityRole="button"
              onPress={() => leaveCheckpoint("skipReflection")}>Skip this reflection</Text>
          </PopupActions>
        </Popup>
      )}

      {finished && (
        <WalkSummary
          routeName={baseRoute.name}
          minutes={Math.max(1, Math.round(((state.endedAt ?? Date.now()) - state.startedAt) / 60000))}
          plannedMinutes={plannedMinutes}
          walkType={walkType}
          meters={distance}
          unit={settings.distance}
          checkpoints={route.checkpoints.map((c, i) => ({ id: c.id, reached: i < state.reachedCount }))}
          reflections={state.entries.length}
          // Back to the landing page, and send the right phone back to its blank
          // page. No reset here: resetting first re-renders this screen as a fresh
          // walk during the fade (a visible flash), and GO on the landing page
          // already resets both phones for the next walk.
          onDone={() => {
            publishSignal("walkClosed");
            router.dismissTo("/landing");
          }}
        />
      )}

      {state.overlay === "endWalk" && (
        <Popup title="End your walk?">
          <PopupCard>
            <Text style={text.body}>
              You've walked {formatDistance(distance, settings.distance)} and reached {state.reachedCount} of {route.checkpoints.length} checkpoints.
              {state.entries.length > 0 ? ` Your ${state.entries.length} reflection${state.entries.length === 1 ? " is" : "s are"} already saved.` : ""}
            </Text>
            <TintNote>This walk can't be resumed.</TintNote>
          </PopupCard>
          <View style={{ gap: space.md }}>
            <Button label="Keep walking" variant="white" size="compact" fullWidth onPress={() => dispatch({ type: "closeOverlay" })} />
            <Button label="End walk" variant="outline" size="compact" fullWidth onPress={() => dispatch({ type: "endWalk", at: Date.now() })} />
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
  topBar: { position: "absolute", left: space.lg, right: 96, flexDirection: "row", alignItems: "center", gap: space.md },
  rightControls: { position: "absolute", right: space.lg, alignItems: "center", gap: space.md },
  promptArea: { position: "absolute", left: space.lg, right: space.lg, gap: space.md, alignItems: "stretch" },
  mapLink: {
    alignSelf: "center", color: colors.white, backgroundColor: "rgba(66,53,49,0.85)",
    paddingVertical: 6, paddingHorizontal: 12, overflow: "hidden", borderRadius: 2,
  },
});
