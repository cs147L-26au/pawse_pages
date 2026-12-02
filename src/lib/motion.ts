// src/lib/motion.ts — Apple-like motion helpers.
//
//   Animated.spring(value, { toValue, ...spring(), useNativeDriver: false }).start();
//
// Springs are described the way SwiftUI does (response + damping fraction) and
// converted to Animated's stiffness/damping. Use JS-driven springs
// (useNativeDriver: false) when a gesture drives the value: a new spring on the
// same value then starts from the current position AND velocity. Tap-driven
// motion can run natively and hand over velocity with springAt(), so
// reversing mid-flight is smooth. Animate transforms and opacity only.
// Respect useReducedMotion(): snap to the end state instead of animating.

import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

import { motion } from "../constants/theme";

/** Animated.spring config for a SwiftUI-style spring (1 = critically damped). */
export function spring(response: number = motion.response, dampingFraction = 1) {
  return {
    stiffness: ((2 * Math.PI) / response) ** 2,
    damping: (4 * Math.PI * dampingFraction) / response,
    mass: 1,
    restDisplacementThreshold: 0.5,
    restSpeedThreshold: 0.5,
  };
}

/**
 * Apple's SwiftUI spring presets (duration 0.5 s; dampingFraction = 1 - bounce),
 * for values that run 0 → 1 (opacity, scale, progress). Their rest thresholds
 * are tiny, so the spring settles all the way instead of snapping at the end.
 *   smooth: no bounce (.smooth) · snappy: a hint of bounce (.snappy)
 *   bouncy: a visible bounce (.bouncy) · press: quick, for touch-down
 */
export const unitSpring = (response: number, dampingFraction = 1) => ({
  ...spring(response, dampingFraction),
  restDisplacementThreshold: 0.001,
  restSpeedThreshold: 0.001,
});
export const appleSpring = {
  smooth: unitSpring(0.5, 1),
  snappy: unitSpring(0.5, 0.85),
  bouncy: unitSpring(0.5, 0.7),
  press: unitSpring(0.25, 1),
} as const;

/** Critically damped normally; a subtle bounce only after a fast flick (px/s). */
export function springForVelocity(velocity: number) {
  return spring(motion.response, Math.abs(velocity) > motion.flickVelocity ? motion.flickBounce : 1);
}

/** True while the system "Reduce Motion" setting is on. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => active && setReduced(on));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

type SpringConfig = ReturnType<typeof spring>;

/**
 * Where a spring is `t` seconds after it started from `from` (moving at `v0`
 * px/s) toward `to`: the same closed form Animated uses. Native-driven springs
 * can't report their velocity back to JS, so use this to hand the current
 * velocity to the next spring when interrupting one.
 */
export function springAt(cfg: SpringConfig, from: number, to: number, v0: number, t: number) {
  const { stiffness: k, damping: c, mass: m } = cfg;
  const zeta = c / (2 * Math.sqrt(k * m));
  const w0 = Math.sqrt(k / m);
  const x0 = to - from;
  const u0 = -v0;
  if (zeta < 1 - 1e-6) {
    const w1 = w0 * Math.sqrt(1 - zeta * zeta);
    const env = Math.exp(-zeta * w0 * t);
    const a = (u0 + zeta * w0 * x0) / w1;
    return {
      position: to - env * (a * Math.sin(w1 * t) + x0 * Math.cos(w1 * t)),
      velocity:
        zeta * w0 * env * (Math.sin(w1 * t) * a + x0 * Math.cos(w1 * t)) -
        env * (Math.cos(w1 * t) * (u0 + zeta * w0 * x0) - w1 * x0 * Math.sin(w1 * t)),
    };
  }
  const env = Math.exp(-w0 * t);
  return {
    position: to - env * (x0 + (u0 + w0 * x0) * t),
    velocity: env * (u0 * (t * w0 - 1) + t * x0 * w0 * w0),
  };
}
