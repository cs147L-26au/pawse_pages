// src/components/ui/SpringSlots.tsx — content on an endless strip of slots
// that springs to `position` (any integer), with motion blur while moving.
//
//   <SpringSlots position={n} extent={24} axis="y" renderSlot={(p, ghost) => …} />
//
// Slot p sits at p × extent along the axis; the strip springs (interruptibly)
// so slot `position` is centred. Moving +1 slides content toward −axis (left
// or up), so the next slot enters from the right / bottom.
// Motion blur: faint copies trail behind the moving content, strongest at the
// start of a move and fading as it settles. renderSlot(p, true) draws a trail
// copy (hide parts you don't want blurred, keeping their layout).
// Reduced Motion: snaps, no blur.

import { useEffect, useRef, type ReactNode } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { spring, useReducedMotion } from "../../lib/motion";

type Props = {
  position: number;
  /** Slot size along the axis, in px: how far one step moves. */
  extent: number;
  axis: "x" | "y";
  renderSlot: (position: number, ghost: boolean) => ReactNode;
  /** Number of motion-blur trail copies (0 = none). */
  trail?: number;
  style?: StyleProp<ViewStyle>;
};

const WINDOW = 3; // slots rendered on each side, so fast repeated taps stay filled
const TRAIL_SPACING = 0.07; // each trail copy lags this share of the remaining distance

export default function SpringSlots({ position, extent, axis, renderSlot, trail = 3, style }: Props) {
  const reduced = useReducedMotion();
  // offset: where the strip is; target: where it's heading (negated).
  // lag = offset + target = remaining distance (0 at rest): drives the blur.
  const offset = useRef(new Animated.Value(-position * extent)).current;
  const target = useRef(new Animated.Value(position * extent)).current;
  const lag = useRef(Animated.add(offset, target)).current;

  useEffect(() => {
    target.setValue(position * extent);
    if (reduced) {
      offset.stopAnimation();
      offset.setValue(-position * extent);
      return;
    }
    // JS-driven, so a new tap mid-flight keeps the current velocity.
    Animated.spring(offset, { toValue: -position * extent, ...spring(), useNativeDriver: false }).start();
  }, [position, extent, reduced, offset, target]);

  const blur = lag.interpolate({
    inputRange: [-extent, -extent * 0.1, 0, extent * 0.1, extent],
    outputRange: [1, 1, 0, 1, 1],
    extrapolate: "clamp",
  });
  const translate = (p: number, lagShare: number) => {
    const base = Animated.add(offset, p * extent);
    const value = lagShare ? Animated.add(base, Animated.multiply(lag, lagShare)) : base;
    return axis === "x" ? [{ translateX: value }] : [{ translateY: value }];
  };

  const slots = [];
  for (let p = position - WINDOW; p <= position + WINDOW; p++) {
    for (let i = reduced ? 0 : trail; i >= 1; i--) {
      slots.push(
        <Animated.View
          key={`${p}-trail-${i}`}
          pointerEvents="none"
          style={[styles.slot, { transform: translate(p, TRAIL_SPACING * i), opacity: Animated.multiply(blur, 0.3 / i) }]}
        >
          {renderSlot(p, true)}
        </Animated.View>,
      );
    }
    slots.push(
      <Animated.View
        key={p}
        pointerEvents="none"
        style={[styles.slot, { transform: translate(p, 0), opacity: reduced ? 1 : blur.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }) }]}
      >
        {renderSlot(p, false)}
      </Animated.View>,
    );
  }

  return (
    <View style={[styles.clip, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Invisible copy of the current slot gives the strip its size. */}
      <View style={styles.sizer}>{renderSlot(position, false)}</View>
      {slots}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  sizer: { opacity: 0 },
  slot: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
});
