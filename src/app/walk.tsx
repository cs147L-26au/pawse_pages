// src/app/walk.tsx — LEFT screen of the booklet: live map + walk pop-ups.
// Flow (Task 1): close the book → walk → Checkpoint X (pick a letter) →
// open letter → prompt pinned while you reflect on the right page →
// CONTINUE WALKING → … → Summary pop-up.
// State lives in src/state/walkSession.tsx (shared with the right page).
// Styling follows Jia's final design system (src/constants/theme.ts).

import { useEffect, useMemo, useRef, useState } from "react";
import { useKeepAwake } from "expo-keep-awake";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { demoRouteAround, HARDCODED_WALK, isUnsetRoute, type LatLng } from "../config/routes";
import { dealLetters, type CheckpointLetters } from "../config/letters";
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
import DirectionsBanner from "../components/DirectionsBanner";
import { useTurnByTurn } from "../hooks/useTurnByTurn";
import { speechStage, spokenDirection, type SpeechStage } from "../lib/directions";
import { say, stopSpeaking } from "../lib/speech";
import * as haptics from "../lib/haptics";
import DevPageSwitch from "../components/DevPageSwitch";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import { Hairline, Popup, PopupActions, PopupCard, TintNote } from "../components/ui/Popup";
import { CollectedTag, LetterCard, PromptPin } from "../components/ui/Letters";
import { FadeUp } from "../components/ui/Motion";
import HowItWorksPopup from "../components/HowItWorksPopup";

export default function WalkScreen() {
  // The walk GO planned from the saved Preferences (src/lib/walkPlan.ts):
  // route, path, time and walk type. Read once, when the screen opens. No
  // plan (GO fell back to the test route) → HARDCODED_WALK, as before.
  const [plan] = useState(getPlannedWalk);
  const { route: baseRoute, plannedMinutes, walkType } = plan ?? HARDCODED_WALK;
  // Keep the screen on during the walk: iOS pauses GPS and spoken directions
  // once the phone locks, and the booklet stays "closed" with the screen on.
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const text = useText();
  const { state, dispatch } = useWalkSession();
  // This walk's letters, at random from the bank (same for the whole walk).
  const dealt = useMemo(() => dealLetters(state.startedAt), [state.startedAt]);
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
      haptics.checkpoint(); // Settings → Buzz at checkpoints
      dispatch({ type: "arrive", checkpointId: checkpoint.id, index });
    },
    state.startedAt,
  );

  // No location (Simulator without a location, Location off, or GPS too slow):
  // after 8 s, show the walk from its start point instead of spinning forever.
  // You can still walk it with the demo long-press on the footer.
  const [noGps, setNoGps] = useState(false);
  useEffect(() => {
    if (status === "tracking") return setNoGps(false);
    if (status === "denied" || status === "error") return setNoGps(true);
    const t = setTimeout(() => setNoGps(true), 8000);
    return () => clearTimeout(t);
  }, [status]);
  const here = current ?? (noGps ? route.start.coordinate : null);

  // Turn-by-turn directions: the banner up top + spoken directions (audio button).
  const navPoints = useMemo(
    () => [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)],
    [route],
  );
  const turn = useTurnByTurn(navPoints, current, state.reachedCount);
  const turnCheckpointId = turn ? route.checkpoints[turn.maneuver.leg]?.id : undefined;
  // Spoken directions, like a calm walking guide: once when a turn comes up
  // (far: "keep walking for…", soon: "in about 50 meters…"), and once more as
  // you reach it ("turn right here"). Never repeats a stage it already said.
  const spoken = useRef<{ index: number; stage: SpeechStage } | null>(null);
  useEffect(() => {
    if (!turn || !audioOn || state.phase !== "walking") return;
    const stage = speechStage(turn.meters);
    const order: SpeechStage[] = ["far", "soon", "now"];
    const last = spoken.current;
    if (last?.index === turn.index && order.indexOf(stage) <= order.indexOf(last.stage)) return;
    spoken.current = { index: turn.index, stage };
    say(spokenDirection(turn.maneuver, turn.meters, settings.distance, turnCheckpointId, stage));
  }, [turn, audioOn, state.phase, settings.distance, turnCheckpointId]);
  useEffect(() => { if (!audioOn) stopSpeaking(); }, [audioOn]);

  // Haptic turn cues (book closed, sound off): a soft tap when a turn comes up,
  // then 2 taps for right / 3 for left as you reach it. Settings → Buzz.
  const tapped = useRef<{ index: number; stage: SpeechStage } | null>(null);
  useEffect(() => {
    if (!turn || state.phase !== "walking" || turn.maneuver.type === "arrive" || turn.maneuver.type === "depart") return;
    const stage = speechStage(turn.meters);
    if (stage === "far") return;
    const last = tapped.current;
    if (last?.index === turn.index && (last.stage === "now" || stage === "soon")) return;
    tapped.current = { index: turn.index, stage };
    if (stage === "soon") haptics.turnSoon();
    else haptics.turnNow(turn.maneuver.modifier);
  }, [turn, state.phase]);

  // Walk complete: a success buzz.
  useEffect(() => {
    if (state.phase === "finished") haptics.walkComplete();
  }, [state.phase]);
  useEffect(() => () => stopSpeaking(), []);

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

  if (status === "loading" && !noGps) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brown} />
        <Text style={text.body}>Finding your location…</Text>
      </View>
    );
  }
  if (!here) {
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

  const cp = state.activeCheckpoint as keyof CheckpointLetters | null;
  const letters = cp ? dealt[cp] : null;
  const top = insets.top + space.sm;
  const finished = state.phase === "finished";
  const showPrompt = state.phase === "reflecting" && state.letter;
  const showTag = state.letter && (state.phase === "letterOpen" || state.phase === "reflecting");

  return (
    <View style={styles.screen}>
      <WalkMap route={route} path={path} walked={walked} reachedCount={state.reachedCount} center={here} current={here} />

      {/* No location: say so, and how to walk anyway */}
      {!current && !finished && state.phase === "walking" && (
        <View style={[styles.noGps, { bottom: footerSpace + space.lg }]} pointerEvents="none">
          <Text style={[text.caption, { color: colors.white, textAlign: "center" }]}>
            No location yet. Hold the footer to walk to the next checkpoint.
          </Text>
        </View>
      )}

      {/* Top-left: ✕ end walk (63 at walk start, 56 in progress) + collected tag */}
      {!finished && (
        <View style={[styles.topBar, { top }]} pointerEvents="box-none">
          <IconButton kind="close" large={state.phase === "intro"} accessibilityLabel="End walk"
            onPress={() => dispatch({ type: "openOverlay", overlay: "endWalk" })} />
          {showTag && state.letter && <CollectedTag letter={state.letter} />}
        </View>
      )}

      {/* Top-middle: next turn, between the ✕ and the audio button */}
      {!finished && !showTag && state.phase === "walking" && turn && (
        <View style={[styles.directions, { top }]} pointerEvents="box-none">
          <DirectionsBanner turn={turn} unit={settings.distance} checkpointId={turnCheckpointId} />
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
          {/* The two letters arrive one after the other; tapping one opens its envelope */}
          {letters.map((l, i) => (
            <FadeUp key={l.id} delay={150 + i * 140} distance={24}>
              <LetterCard letter={l} onPress={() => dispatch({ type: "chooseLetter", letter: l })} />
            </FadeUp>
          ))}
          <PopupActions>
            <Text style={[text.link, { color: colors.white }]} accessibilityRole="button"
              onPress={() => leaveCheckpoint("notNow")}>Not now</Text>
          </PopupActions>
        </Popup>
      )}

      {state.phase === "letterOpen" && state.letter && (
        <Popup>
          {/* The letter unfolds up out of the envelope */}
          <FadeUp distance={28}>
          <PopupCard>
            <Text style={text.letterTitle} accessibilityRole="header">{state.letter.title}</Text>
            <Hairline />
            <Text style={text.body}>{state.letter.body}</Text>
            <Hairline />
            <TintNote>{state.letter.prompt}</TintNote>
          </PopupCard>
          </FadeUp>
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
          start={route.start.coordinate}
          end={plan?.endsInLoop ? null : route.checkpoints[route.checkpoints.length - 1]?.coordinate ?? null}
          minutes={Math.max(1, Math.round(((state.endedAt ?? Date.now()) - state.startedAt) / 60000))}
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
  noGps: {
    position: "absolute", alignSelf: "center", backgroundColor: "rgba(66,53,49,0.85)",
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 2,
  },
  directions: { position: "absolute", left: space.lg + size.iconButton + space.sm, right: space.lg + size.iconButton + space.sm },
  rightControls: { position: "absolute", right: space.lg, alignItems: "center", gap: space.md },
  promptArea: { position: "absolute", left: space.lg, right: space.lg, gap: space.md, alignItems: "stretch" },
  mapLink: {
    alignSelf: "center", color: colors.white, backgroundColor: "rgba(66,53,49,0.85)",
    paddingVertical: 6, paddingHorizontal: 12, overflow: "hidden", borderRadius: 2,
  },
});
