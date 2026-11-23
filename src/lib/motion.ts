// src/lib/motion.ts — Apple-like motion helpers.
//
//   Animated.spring(value, { toValue, ...spring(), useNativeDriver: false }).start();
//
// Springs are described the way SwiftUI does (response + damping fraction) and
// converted to Animated's stiffness/damping. Use JS-driven springs
// (useNativeDriver: false) where interruption matters: a new spring on the
// same value then starts from the current position AND velocity, so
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
