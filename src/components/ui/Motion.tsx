// src/components/ui/Motion.tsx — small, reusable animations (built-in Animated,
// native driver, so no rebuild needed), all on Apple's SwiftUI springs
// (appleSpring in src/lib/motion.ts). Every one snaps to its end state when
// the system "Reduce Motion" setting is on (useReducedMotion).
//
//   <FadeUp delay={120}>…</FadeUp>            fade + rise in on mount
//   <Stamp play={done}>…</Stamp>              wax-seal stamp when `play` turns true
//   <PageTurn pageKey={k}>…</PageTurn>        slide in from the right when `k` changes
//   <PulseRing size={38} color={…} />         soft looping ring (you-are-here dot)
//   const press = usePressScale();            shrink while pressed, spring back
//   const bump = useBump(key);                quick 1 → 1.15 → 1 when `key` changes

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { appleSpring, useReducedMotion } from "../../lib/motion";

type Wrap = { children?: ReactNode; style?: StyleProp<ViewStyle> };

/** Fades in and rises `distance` px, after `delay` ms. Runs once, on mount. */
export function FadeUp({ children, style, delay = 0, distance = 12 }: Wrap & {
  delay?: number; distance?: number;
}) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, ...appleSpring.smooth, useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [reduced, v, delay]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/**
 * Wax-seal stamp: comes down big and tilted, lands with a small bounce.
 * Plays when `play` turns from false to true. `onMount` also plays it when
 * the component first appears with `play` already true.
 */
export function Stamp({ children, style, play, onMount = false, delay = 0 }: Wrap & {
  play: boolean; onMount?: boolean; delay?: number;
}) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(play && !onMount ? 1 : 0)).current;
  const was = useRef(onMount ? false : play);

  useLayoutEffect(() => {
    const before = was.current;
    was.current = play;
    if (!play) { v.setValue(0); return; }
    if (before || reduced) { v.setValue(1); return; }
    v.setValue(0);
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, ...appleSpring.bouncy, useNativeDriver: true }),
    ]);
    anim.start();
    return () => { anim.stop(); v.setValue(1); };
  }, [play, reduced, v, delay]);

  // Not stamped yet (play false) looks normal; only the stamp itself animates.
  const scale = play ? v.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) : 1;
  const rotate = play ? v.interpolate({ inputRange: [0, 1], outputRange: ["-14deg", "0deg"] }) : "0deg";
  const opacity = play ? v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: "clamp" }) : 1;
  return <Animated.View style={[style, { opacity, transform: [{ scale }, { rotate }] }]}>{children}</Animated.View>;
}

/** Turns to a new page (slides in from the right) whenever `pageKey` changes. Not on first show. */
export function PageTurn({ children, style, pageKey }: Wrap & { pageKey: string }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  // Layout effect: hide the new page before it paints, then turn it in.
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced) { v.setValue(1); return; }
    v.setValue(0);
    const anim = Animated.spring(v, { toValue: 1, ...appleSpring.smooth, useNativeDriver: true });
    anim.start();
    return () => { anim.stop(); v.setValue(1); };
  }, [pageKey, reduced, v]);
  const translateX = v.interpolate({ inputRange: [0, 1], outputRange: [48, 0] });
  const rotateY = v.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "0deg"] });
  return (
    <Animated.View style={[style, { opacity: v, transformOrigin: "left", transform: [{ perspective: 900 }, { translateX }, { rotateY }] }]}>
      {children}
    </Animated.View>
  );
}

/** A soft ring that grows and fades, over and over (sits behind a marker). */
export function PulseRing({ size, color }: { size: number; color: string }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const anim = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    anim.start();
    return () => anim.stop();
  }, [reduced, v]);
  if (reduced) return null;
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  return (
    <Animated.View pointerEvents="none"
      style={[styles.ring, { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity, transform: [{ scale }] }]} />
  );
}

/** Press feedback: shrink to `to` while held, spring back on release. */
export function usePressScale(to = 0.96) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const go = (toValue: number) => {
    if (reduced) { scale.setValue(1); return; }
    // Down fast and flat; back up with Apple's bouncy spring.
    Animated.spring(scale, { toValue, ...(toValue === 1 ? appleSpring.bouncy : appleSpring.press), useNativeDriver: true }).start();
  };
  return {
    style: { transform: [{ scale }] },
    onPressIn: () => go(to),
    onPressOut: () => go(1),
  };
}

/** A quick "look here" bump (1 → 1.15 → 1) each time `trigger` changes to a new non-null value. */
export function useBump(trigger: string | null) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (trigger == null || reduced) return;
    const anim = Animated.sequence([
      Animated.spring(v, { toValue: 1.15, ...appleSpring.press, useNativeDriver: true }),
      Animated.spring(v, { toValue: 1, ...appleSpring.bouncy, useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [trigger, reduced, v]);
  return { transform: [{ scale: v }] };
}

const styles = StyleSheet.create({
  ring: { position: "absolute" },
});
