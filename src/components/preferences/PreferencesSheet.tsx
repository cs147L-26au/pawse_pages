// src/components/preferences/PreferencesSheet.tsx — the Preferences bottom
// sheet (design: docs/design/preferences/). Tap the chevron, or drag the top
// of the sheet, to collapse it to just LOOP ROUTE? or expand it to
// every control. BACK / SAVE sit in a footer pinned to the screen bottom, so
// they show in both states. The expanded sheet's top stops below the map
// instructions (maxTop); the body scrolls if it doesn't fit. The screen owns
// the values; collapsing never loses them.
//
// Motion (src/lib/motion.ts): the whole sheet slides with a translateY spring
// (critically damped; a subtle bounce only after a fast flick). It's
// interruptible: tapping or grabbing mid-flight continues from the current
// position and velocity. The chevron flips continuously with the slide.
// Reduced Motion: snaps.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated, PanResponder, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions,
} from "react-native";
import Svg, { Polyline } from "react-native-svg";

import type { Preferences } from "../../config/preferences";
import { colors, radius, shadow, space } from "../../constants/theme";
import { springForVelocity, useReducedMotion } from "../../lib/motion";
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
  maxTop: number; // screen y the sheet's top edge may not go above
};

const BODY_GAP = 36; // loop row → TOTAL TIME, when expanded
const RUBBER_BAND = 0.3; // drag resistance past the open/closed ends
const PROJECTION_S = 0.2; // how far a release "throws" the sheet, in seconds of velocity

export default function PreferencesSheet({ value, onChange, onBack, onSave, saving, bottomInset, maxTop }: Props) {
  const text = useText();
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const [expanded, setExpanded] = useState(true);
  const [bodyHeight, setBodyHeight] = useState(0); // distance the sheet slides to collapse
  const [footerHeight, setFooterHeight] = useState(0);
  // Stable setters (reading the latest value from a ref), so tapping one
  // control doesn't re-render the others mid-animation.
  const valueRef = useRef({ value, onChange });
  valueRef.current = { value, onChange };
  const set = useCallback((changes: Partial<Preferences>) => {
    const { value: v, onChange: change } = valueRef.current;
    change({ ...v, ...changes });
  }, []);
  const setMinutes = useCallback((plannedMinutes: number) => set({ plannedMinutes }), [set]);
  const setWalkType = useCallback((walkType: Preferences["walkType"]) => set({ walkType }), [set]);

  // 0 = expanded; bodyHeight = collapsed (body slid below the screen edge).
  const slide = useRef(new Animated.Value(0)).current;

  // Latest values for the PanResponder, which is created once.
  const latest = useRef({ bodyHeight, reduced, expanded, footerHeight });
  latest.current = { bodyHeight, reduced, expanded, footerHeight };

  const settle = (open: boolean, velocity = 0) => {
    setExpanded(open);
    const toValue = open ? 0 : latest.current.bodyHeight;
    if (latest.current.reduced) {
      slide.stopAnimation();
      slide.setValue(toValue);
      return;
    }
    // JS-driven so it inherits the current velocity when interrupting.
    Animated.spring(slide, { toValue, velocity, ...springForVelocity(velocity), useNativeDriver: false }).start();
  };
  const settleRef = useRef(settle);
  settleRef.current = settle;

  // Keep the collapsed position right if the body's height changes (text size).
  // (Reads `expanded` from the ref: collapsing itself must not cut the spring short.)
  useEffect(() => {
    if (!latest.current.expanded) slide.setValue(bodyHeight);
  }, [bodyHeight, slide]);

  const drag = useRef(
    (() => {
      let start = 0;
      return PanResponder.create({
        // Taps still reach the chevron and the switch; only vertical drags are taken.
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          slide.stopAnimation((v) => (start = v));
        },
        onPanResponderMove: (_, g) => {
          const max = latest.current.bodyHeight;
          const next = start + g.dy;
          // Upward band stops at the footer's height so no map shows between sheet and footer.
          const banded = next < 0 ? Math.max(next * RUBBER_BAND, -latest.current.footerHeight) : next > max ? max + (next - max) * RUBBER_BAND : next;
          slide.setValue(banded);
        },
        onPanResponderRelease: (_, g) => {
          const velocity = g.vy * 1000; // px/ms → px/s
          const projected = start + g.dy + velocity * PROJECTION_S;
          settleRef.current(projected < latest.current.bodyHeight / 2, velocity);
        },
        onPanResponderTerminate: (_, g) => {
          settleRef.current(start + g.dy < latest.current.bodyHeight / 2, g.vy * 1000);
        },
      });
    })(),
  ).current;

  const bottomPad = Math.max(bottomInset, space.lg);
  // Chevron points down when open and up when closed, flipping through flat as it slides.
  const chevronFlip = useMemo(
    () => slide.interpolate({ inputRange: [0, Math.max(bodyHeight, 1)], outputRange: [1, -1], extrapolate: "clamp" }),
    [slide, bodyHeight],
  );

  return (
    <>
      <Animated.View style={[styles.wrap, { transform: [{ translateY: slide }] }]}>
        {/* Shadow on the view with the background: Android only draws elevation there. */}
        <View style={[styles.sheet, shadow.card, { maxHeight: height - maxTop - space.lg, paddingBottom: footerHeight }]}>
          <View {...drag.panHandlers}>
            <Pressable
              onPress={() => settle(!expanded)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={expanded ? "Collapse preferences" : "Expand preferences"}
              style={styles.handle}
            >
              <Animated.View style={{ transform: [{ scaleY: chevronFlip }] }}>
                <Chevron />
              </Animated.View>
            </Pressable>

            <View style={styles.loopRow}>
              <Text style={[text.prefHeading, styles.loopLabel]}>Loop route?</Text>
              <Switch
                value={value.endsInLoop}
                onValueChange={(endsInLoop) => set({ endsInLoop })}
                trackColor={{ true: colors.okGreen, false: colors.brown }}
                thumbColor={colors.white}
                ios_backgroundColor={colors.brown}
                accessibilityLabel="Loop route"
              />
            </View>
          </View>

          {/* Always rendered so it can slide; hidden from touch and VoiceOver when collapsed. */}
          <View
            style={styles.body}
            onLayout={(e) => setBodyHeight(e.nativeEvent.layout.height)}
            pointerEvents={expanded ? "auto" : "none"}
            accessibilityElementsHidden={!expanded}
            importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
          >
            <ScrollView
              contentContainerStyle={[styles.bodyContent, { paddingTop: BODY_GAP }]}
              bounces={false}
            >
              <Text style={[text.prefHeading, styles.heading]}>Total time (estimated)</Text>
              <TimeStepper minutes={value.plannedMinutes} onChange={setMinutes} />

              <Text style={[text.prefHeading, styles.heading, styles.walkTypeHeading]}>Walk type</Text>
              <WalkTypeCarousel value={value.walkType} onChange={setWalkType} />
            </ScrollView>
          </View>
        </View>
      </Animated.View>
      {/* Pinned footer, drawn over the sheet so it stays put as the sheet slides. */}
      <View
        style={[styles.footer, { paddingBottom: bottomPad }]}
        onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}
      >
        <View style={styles.actions}>
          <ActionButton label="BACK" accessibilityLabel="Back without saving" onPress={onBack} disabled={saving} style={styles.back} />
          <ActionButton label="SAVE" accessibilityLabel="Save preferences" onPress={onSave} disabled={saving} style={styles.save} />
        </View>
      </View>
    </>
  );
}

/** The flat chevron handle, drawn pointing down. */
function Chevron() {
  return (
    <Svg width={38} height={8} viewBox="0 0 38 8">
      <Polyline
        points="1,1 19,7 37,1"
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
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0 },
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
  bodyContent: { paddingHorizontal: 30 },
  heading: { textAlign: "center", marginBottom: space.xl },
  walkTypeHeading: { marginTop: 44, marginBottom: space.md },
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    backgroundColor: colors.cream, paddingHorizontal: 30, paddingTop: space.xl,
  },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  back: { width: 86, height: 46 },
  save: { width: 82, height: 46 },
});
