// src/components/preferences/PreferencesSheet.tsx — the Preferences bottom
// sheet (design: docs/design/preferences/). Tap the chevron to collapse it to
// just ROUTE ENDS IN LOOP?, or to expand it to every control + BACK / SAVE.
// The screen owns the values; collapsing never loses them.

import { useState } from "react";
import {
  LayoutAnimation, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions,
} from "react-native";
import Svg, { Polyline } from "react-native-svg";

import type { Preferences } from "../../config/preferences";
import { colors, radius, shadow, space } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";
import TimeStepper from "./TimeStepper";
import WalkTypeCarousel from "./WalkTypeCarousel";

type Props = {
  value: Preferences;
  onChange: (value: Preferences) => void;
  onBack: () => void;
  onSave: () => void;
  saving: boolean;
  bottomInset: number;
};

export default function PreferencesSheet({ value, onChange, onBack, onSave, saving, bottomInset }: Props) {
  const text = useText();
  const { height } = useWindowDimensions();
  const [expanded, setExpanded] = useState(true);
  const set = (changes: Partial<Preferences>) => onChange({ ...value, ...changes });

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((e) => !e);
  };

  return (
    <View style={styles.shadowWrap}>
      {/* Shadow on the view with the background: Android only draws elevation there. */}
      <View style={[styles.sheet, shadow.card, { maxHeight: height * 0.85, paddingBottom: Math.max(bottomInset, space.lg) }]}>
        <Pressable
          onPress={toggle}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={expanded ? "Collapse preferences" : "Expand preferences"}
          style={styles.handle}
        >
          <Chevron up={!expanded} />
        </Pressable>

        <View style={styles.loopRow}>
          <Text style={[text.prefHeading, styles.loopLabel]}>Route ends in loop?</Text>
          <Switch
            value={value.endsInLoop}
            onValueChange={(endsInLoop) => set({ endsInLoop })}
            trackColor={{ true: colors.okGreen, false: colors.brown }}
            thumbColor={colors.white}
            ios_backgroundColor={colors.brown}
            accessibilityLabel="Route ends in loop"
          />
        </View>

        {expanded && (
          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} bounces={false}>
            <Text style={[text.prefHeading, styles.heading]}>Total time (estimated)</Text>
            <TimeStepper minutes={value.plannedMinutes} onChange={(plannedMinutes) => set({ plannedMinutes })} />

            <Text style={[text.prefHeading, styles.heading, styles.walkTypeHeading]}>Walk type</Text>
            <WalkTypeCarousel value={value.walkType} onChange={(walkType) => set({ walkType })} />

            <View style={styles.actions}>
              <ActionButton label="BACK" accessibilityLabel="Back without saving" onPress={onBack} disabled={saving} style={styles.back} />
              <ActionButton label="SAVE" accessibilityLabel="Save preferences" onPress={onSave} disabled={saving} style={styles.save} />
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

/** The flat chevron handle: points down when open (collapse), up when closed. */
function Chevron({ up }: { up: boolean }) {
  return (
    <Svg width={38} height={8} viewBox="0 0 38 8">
      <Polyline
        points={up ? "1,7 19,1 37,7" : "1,1 19,7 37,1"}
        fill="none"
        stroke={colors.brown}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  shadowWrap: { position: "absolute", left: 0, right: 0, bottom: 0 },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card,
    paddingTop: space.md,
  },
  handle: { alignSelf: "center", paddingVertical: space.sm, paddingHorizontal: space.lg },
  loopRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.lg,
    paddingHorizontal: 30, marginTop: space.lg,
  },
  loopLabel: { flex: 1 },
  body: { flexShrink: 1 },
  bodyContent: { paddingHorizontal: 30, paddingTop: 36 },
  heading: { textAlign: "center", marginBottom: space.xl },
  walkTypeHeading: { marginTop: 44, marginBottom: space.md },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 42 },
  back: { width: 86, height: 46 },
  save: { width: 82, height: 46 },
});
