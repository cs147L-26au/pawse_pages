// src/components/ui/SpringSlots.tsx — content on an endless strip of slots
// that springs to `position` (any integer), with motion blur while moving.
//
//   const DigitSlot = ({ p, ghost }: SlotProps) => …;   // module level
//   <SpringSlots position={n} extent={24} axis="y" Slot={DigitSlot} />
//
// Slot p sits at p × extent along the axis; the strip springs (interruptibly)
// so slot `position` is centred. Moving +1 slides content toward −axis (left
// or up), so the next slot enters from the right / bottom.
// Motion blur: faint copies of the strip trail behind it, strongest at the
// start of a move and fading as it settles. The lag is capped in px
// (lib/motionBlur.ts), so wide strips don't show ghost copies.
// <Slot ghost /> draws a trail copy: keep it cheap (e.g. icon only, with
// spacers holding the layout).
// Reduced Motion: snaps, no blur.
//
// Performance: the springs run on the native UI thread, and only whole
// strips move (1 + `trail`), whose animated nodes are built once. Slots
// inside a strip are placed statically and memoized on (p, ghost), so a tap
// re-renders only the slot entering each strip, plus the invisible sizer.
// `Slot` is a component type, so defining it at module level keeps it stable;
// it reads its own hooks (e.g. useText) to follow app-wide settings.

import { memo, useEffect, useMemo, useRef, type ComponentType } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { spring, springAt, useReducedMotion } from "../../lib/motion";
import { BLUR_CAP_PX, MAIN_BLUR_OPACITY, TRAIL_SPACING, blurRamp, trailOpacity } from "../../lib/motionBlur";

export type SlotProps = { p: number; ghost: boolean };

type Props = {
  position: number;
  /** Slot size along the axis, in px: how far one step moves. */
  extent: number;
  axis: "x" | "y";
  /** Draws slot p. Define it at module level, not inline. */
  Slot: ComponentType<SlotProps>;
  /** Number of motion-blur trail copies (0 = none). */
  trail?: number;
  style?: StyleProp<ViewStyle>;
};

const WINDOW = 2; // slots rendered on each side, so fast repeated taps stay filled
const SPRING = spring();

// One slot, positioned statically. Re-renders only when its own props change,
// so a tap re-renders just the slot entering the window.
const Positioned = memo(function Positioned({ p, ghost, extent, axis, Slot }: SlotProps & {
  extent: number;
  axis: "x" | "y";
  Slot: ComponentType<SlotProps>;
}) {
  const at = p * extent;
  return (
    <View style={[styles.slot, axis === "x" ? { left: at, width: extent } : { top: at, height: extent }]}>
      <Slot p={p} ghost={ghost} />
    </View>
  );
});

export default function SpringSlots({ position, extent, axis, Slot, trail = 2, style }: Props) {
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
    const lag = Animated.add(offset, target).interpolate({
      inputRange: [-BLUR_CAP_PX, BLUR_CAP_PX],
      outputRange: [-BLUR_CAP_PX, BLUR_CAP_PX],
      extrapolate: "clamp",
    });
    const ramp = blurRamp(extent);
    const blur = lag.interpolate({ inputRange: [-ramp, 0, ramp], outputRange: [1, 0, 1], extrapolate: "clamp" });
    const move = (value: Animated.AnimatedNode) =>
      axis === "x" ? [{ translateX: value }] : [{ translateY: value }];
    return {
      main: { transform: move(offset), opacity: blur.interpolate({ inputRange: [0, 1], outputRange: [1, MAIN_BLUR_OPACITY] }) },
      trails: Array.from({ length: trail }, (_, k) => ({
        transform: move(Animated.add(offset, Animated.multiply(lag, TRAIL_SPACING * (k + 1)))),
        opacity: Animated.multiply(blur, trailOpacity(k + 1)),
      })),
    };
  }, [offset, target, extent, axis, trail]);

  const strip = (ghost: boolean) => {
    const slots = [];
    for (let p = position - WINDOW; p <= position + WINDOW; p++) {
      slots.push(<Positioned key={p} p={p} ghost={ghost} extent={extent} axis={axis} Slot={Slot} />);
    }
    return slots;
  };

  return (
    <View style={[styles.clip, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Invisible copy of the current slot gives the strip its size. */}
      <View style={styles.sizer}><Slot p={position} ghost={false} /></View>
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
