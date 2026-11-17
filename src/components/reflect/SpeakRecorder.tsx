// src/components/reflect/SpeakRecorder.tsx — record a spoken reflection.
// Waveform (gray, newest bars in red), timer, and a round stop/record button.
// TODO(whisper): send the recording to Whisper and show the words as you talk.

import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

import { colors, fonts, space, text } from "../../constants/theme";

const BARS = 36;

type Props = {
  onUpdate: (u: { recording: boolean; durationMs: number; audioUri: string | null }) => void;
};

export function formatClock(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function SpeakRecorder({ onUpdate }: Props) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const rec = useAudioRecorderState(recorder, 120);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.08));
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  // Feed the waveform from the mic level (dB → 0..1).
  useEffect(() => {
    if (!rec.isRecording) return;
    const db = rec.metering ?? -60;
    const v = Math.max(0.08, Math.min(1, (db + 60) / 60));
    setLevels((prev) => [...prev.slice(1), v]);
    onUpdateRef.current({ recording: true, durationMs: rec.durationMillis, audioUri: null });
  }, [rec.isRecording, rec.metering, rec.durationMillis]);

  const start = async () => {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Microphone is off", "Turn on the microphone in Settings to speak a reflection.");
      return;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stop = async () => {
    const duration = rec.durationMillis;
    await recorder.stop();
    onUpdateRef.current({ recording: false, durationMs: duration, audioUri: recorder.uri });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {levels.map((v, i) => (
          <View key={i} style={[styles.bar, {
            height: 6 + v * 34,
            backgroundColor: rec.isRecording && i >= BARS - 10 ? colors.record : colors.muted,
          }]} />
        ))}
      </View>
      <Text style={styles.clock} accessibilityLabel={`Recording time ${formatClock(rec.durationMillis)}`}>
        {formatClock(rec.durationMillis)}
      </Text>
      <Pressable
        onPress={rec.isRecording ? stop : start}
        accessibilityRole="button"
        accessibilityLabel={rec.isRecording ? "Stop recording" : "Start recording"}
        style={styles.button}
      >
        <View style={rec.isRecording ? styles.stopSquare : styles.recordDot} />
      </Pressable>
      {!rec.isRecording && <Text style={text.caption}>{rec.durationMillis ? "Tap to record again" : "Tap to start"}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: space.sm },
  wave: { flexDirection: "row", alignItems: "center", gap: 3, height: 44 },
  bar: { width: 3, borderRadius: 2 },
  clock: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  button: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.white,
    borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center",
    shadowColor: colors.night, shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  stopSquare: { width: 20, height: 20, borderRadius: 3, backgroundColor: colors.record },
  recordDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.record },
});
