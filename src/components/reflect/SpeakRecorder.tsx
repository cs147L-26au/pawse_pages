// src/components/reflect/SpeakRecorder.tsx — speak a reflection.
// Live transcript as you talk (the phone's own speech recognition, via
// expo-speech-recognition), plus the audio saved to a file, unless
// Settings → Keep voice recordings is off (then only the transcript is kept).
// Waveform (muted, newest bars in red), serif timer, round stop/record button.

import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, space } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import { getSettings } from "../../state/settings";

// Speech recognition is native code that only exists in a development build
// made after it was installed. Load it lazily so the page shows a friendly
// message (instead of crashing) in Expo Go or an older build.
let ESR: typeof import("expo-speech-recognition") | null = null;
try {
  ESR = require("expo-speech-recognition");
} catch {
  ESR = null;
}

const BARS = 36;

export type SpeakUpdate = { recording: boolean; durationMs: number; audioUri: string | null; transcript: string };

type Props = {
  transcript: string; // what's been said so far (from the draft)
  onUpdate: (u: Partial<SpeakUpdate>) => void;
};

export function formatClock(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function SpeakRecorder(props: Props) {
  return ESR ? <LiveRecorder {...props} esr={ESR} /> : <RecorderUnavailable />;
}

function RecorderUnavailable() {
  const text = useText();
  return (
    <Text style={[text.caption, { textAlign: "center" }]}>
      Speaking needs the full Pawse & Pages app (a new development build). Try Draw for now.
    </Text>
  );
}

function LiveRecorder({ transcript, onUpdate, esr }: Props & { esr: typeof import("expo-speech-recognition") }) {
  const { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } = esr;
  const text = useText();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.08));
  const startedAt = useRef(0);
  const elapsedBefore = useRef(0); // time recorded in earlier takes
  const before = useRef(""); // transcript from earlier takes (tap record again = keep adding)
  const finals = useRef(""); // finished sentences in this take
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  // ── speech recognition events ──
  useSpeechRecognitionEvent("start", () => {
    startedAt.current = Date.now();
    setRecording(true);
    onUpdateRef.current({ recording: true });
  });
  useSpeechRecognitionEvent("result", (e) => {
    const said = e.results[0]?.transcript ?? "";
    if (e.isFinal) finals.current = join(finals.current, said);
    const live = join(before.current, e.isFinal ? finals.current : join(finals.current, said));
    onUpdateRef.current({ transcript: live });
  });
  useSpeechRecognitionEvent("volumechange", (e) => {
    const v = Math.max(0.08, Math.min(1, (e.value + 2) / 12)); // -2..10 → 0..1
    setLevels((prev) => [...prev.slice(1), v]);
  });
  useSpeechRecognitionEvent("audioend", (e) => {
    if (e.uri) onUpdateRef.current({ audioUri: e.uri });
  });
  useSpeechRecognitionEvent("end", () => {
    if (!startedAt.current) return;
    elapsedBefore.current += Date.now() - startedAt.current;
    startedAt.current = 0;
    setRecording(false);
    setElapsed(elapsedBefore.current);
    onUpdateRef.current({ recording: false, durationMs: elapsedBefore.current });
  });
  useSpeechRecognitionEvent("error", (e) => {
    setRecording(false);
    if (e.error === "aborted" || e.error === "no-speech") return;
    Alert.alert("Couldn't hear you", e.message || "Speech recognition isn't available right now.");
  });

  // Timer while recording.
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setElapsed(elapsedBefore.current + Date.now() - startedAt.current), 250);
    return () => clearInterval(id);
  }, [recording]);

  // Leaving the page mid-recording stops the mic.
  useEffect(() => () => ExpoSpeechRecognitionModule.abort(), []);

  const start = async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Microphone is off", "Turn on the microphone and speech recognition in Settings to speak a reflection.");
      return;
    }
    before.current = transcript;
    finals.current = "";
    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      recordingOptions: { persist: getSettings().keepRecordings }, // Settings → Keep voice recordings
      volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
    });
  };

  const stop = () => ExpoSpeechRecognitionModule.stop();

  return (
    <View style={styles.wrap}>
      <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {levels.map((v, i) => (
          <View key={i} style={[styles.bar, {
            height: 6 + v * 30,
            backgroundColor: recording && i >= BARS - 12 ? colors.record : colors.muted,
          }]} />
        ))}
      </View>
      <Text style={styles.clock} accessibilityLabel={`Recording time ${formatClock(elapsed)}`}>{formatClock(elapsed)}</Text>
      <Pressable
        onPress={recording ? stop : start}
        accessibilityRole="button"
        accessibilityLabel={recording ? "Stop recording" : elapsed ? "Record more" : "Start recording"}
        style={styles.button}
      >
        <View style={recording ? styles.stopSquare : styles.recordDot} />
      </Pressable>
      {/* Clear recording status (heuristic eval: users couldn't tell if it was listening) */}
      <Text style={[text.caption, recording && { color: colors.record }]} accessibilityLiveRegion="polite">
        {recording ? "● Recording… tap to stop" : elapsed ? "Recording stopped · tap to add more" : "Tap to start recording"}
      </Text>
    </View>
  );
}

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: space.sm },
  wave: { flexDirection: "row", alignItems: "center", gap: 3, height: 44 },
  bar: { width: 4, borderRadius: 2 },
  clock: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.ink },
  // Round stop button with a warm-gray ring (design system "Recording controls")
  button: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.white,
    borderWidth: 3, borderColor: colors.rose, alignItems: "center", justifyContent: "center",
  },
  stopSquare: { width: 20, height: 20, borderRadius: 3, backgroundColor: colors.record },
  recordDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.record },
});
