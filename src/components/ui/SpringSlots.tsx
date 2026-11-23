// src/components/ui/SpringSlots.tsx — content on an endless strip of slots
// that springs to `position` (any integer), with motion blur while moving.
//
//   <SpringSlots position={n} extent={24} axis="y" renderSlot={(p, ghost) => …} />
//
// Slot p sits at p × extent along the axis; the strip springs (interruptibly)
// so slot `position` is centred. Moving +1 slides content toward −axis (left
// or up), so the next slot enters from the right / bottom.
// Motion blur: faint copies of the strip trail behind it, strongest at the
// start of a move and fading as it settles. renderSlot(p, true) draws a trail
// copy: keep it cheap (e.g. icon only, with spacers holding the layout).
// Reduced Motion: snaps, no blur.
//
// Performance: the springs run on the native UI thread, and only whole
// strips move (1 + `trail`), whose animated nodes are built once. Slots
// inside a strip are placed statically, so a tap just re-renders children.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { spring, springAt, useReducedMotion } from "../../lib/motion";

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

const WINDOW = 2; // slots rendered on each side, so fast repeated taps stay filled
const TRAIL_SPACING = 0.07; // each trail copy lags this share of the remaining distance
const SPRING = spring();

export default function SpringSlots({ position, extent, axis, renderSlot, trail = 2, style }: Props) {
  const reduced = useReducedMotion();
  // offset: where the strip is; target: where it's heading (negated).
  // lag = offset + target = remaining distance (0 at rest): drives the blur.
  const offset = useRef(new Animated.Value(-position * extent)).current;
  const target = useRef(new Animated.Value(position * extent)).current;
  // The running spring, so an interruption can hand its velocity on.
  const flight = useRef({ from: -position * extent, to: -position * extent, v0: 0, startedAt: 0 });

  useEffect(() => {
    const to = -position * extent;
    target.setValue(-to);
    if (reduced) {
      offset.stopAnimation();
      offset.setValue(to);
      flight.current = { from: to, to, v0: 0, startedAt: 0 };
      return;
    }
    const f = flight.current;
    const now = Date.now();
    const { position: from, velocity } = springAt(SPRING, f.from, f.to, f.v0, (now - f.startedAt) / 1000);
    flight.current = { from, to, v0: velocity, startedAt: now };
    Animated.spring(offset, { toValue: to, velocity, ...SPRING, useNativeDriver: true }).start();
  }, [position, extent, reduced, offset, target]);

  // Animated nodes: built once per extent, not per render.
  const motion = useMemo(() => {
    const lag = Animated.add(offset, target);
    const blur = lag.interpolate({
      inputRange: [-extent, -extent * 0.1, 0, extent * 0.1, extent],
      outputRange: [1, 1, 0, 1, 1],
      extrapolate: "clamp",
    });
    const move = (value: Animated.Value | ReturnType<typeof Animated.add>) =>
      axis === "x" ? [{ translateX: value }] : [{ translateY: value }];
    return {
      main: { transform: move(offset), opacity: blur.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }) },
      trails: Array.from({ length: trail }, (_, k) => {
        const i = k + 1;
        return {
          transform: move(Animated.add(offset, Animated.multiply(lag, TRAIL_SPACING * i))),
          opacity: Animated.multiply(blur, 0.3 / i),
        };
      }),
    };
  }, [offset, target, extent, axis, trail]);

  const strip = (ghost: boolean) => {
    const slots = [];
    for (let p = position - WINDOW; p <= position + WINDOW; p++) {
      const at = p * extent;
      slots.push(
        <View key={p} style={[styles.slot, axis === "x" ? { left: at, width: extent } : { top: at, height: extent }]}>
          {renderSlot(p, ghost)}
        </View>,
      );
    }
    return slots;
  };

  return (
    <View style={[styles.clip, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Invisible copy of the current slot gives the strip its size. */}
      <View style={styles.sizer}>{renderSlot(position, false)}</View>
      {!reduced &&
        motion.trails.map((s, k) => (
          <Animated.View key={`trail-${k}`} pointerEvents="none" style={[styles.strip, s]}>
            {strip(true)}
          </Animated.View>
        ))}
      <Animated.View pointerEvents="none" style={[styles.strip, reduced ? { transform: motion.main.transform } : motion.main]}>
        {strip(false)}
      </Animated.View>
    </View>
  );
}

const fill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  sizer: { opacity: 0 },
  strip: fill,
  slot: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
});
