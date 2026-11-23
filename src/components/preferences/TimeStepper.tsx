// src/components/preferences/TimeStepper.tsx — TOTAL TIME (ESTIMATED):
//   [-5]  [ 15 / MIN ]  [+5]     limits and step come from MINUTES.

import { StyleSheet, Text, View } from "react-native";

import { MINUTES, stepMinutes } from "../../config/preferences";
import { colors } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";

type Props = { minutes: number; onChange: (minutes: number) => void };

export default function TimeStepper({ minutes, onChange }: Props) {
  const text = useText();
  return (
    <View style={styles.row}>
      <ActionButton
        label={`-${MINUTES.step}`}
        accessibilityLabel={`Subtract ${MINUTES.step} minutes`}
        disabled={minutes <= MINUTES.min}
        onPress={() => onChange(stepMinutes(minutes, -1))}
        style={styles.button}
      />
      <View style={styles.value} accessible accessibilityLabel={`${minutes} minutes`} accessibilityLiveRegion="polite">
        <Text style={[text.prefHeading, styles.center]}>{minutes}</Text>
        <Text style={[text.prefHeading, styles.center]}>MIN</Text>
      </View>
      <ActionButton
        label={`+${MINUTES.step}`}
        accessibilityLabel={`Add ${MINUTES.step} minutes`}
        disabled={minutes >= MINUTES.max}
        onPress={() => onChange(stepMinutes(minutes, 1))}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 40 },
  button: { width: 51, height: 46 },
  value: {
    minWidth: 110, minHeight: 73, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 2, borderColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  center: { textAlign: "center" },
});
