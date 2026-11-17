// src/components/reflect/DrawPad.tsx — draw with your finger.
// Strokes are saved as SVG paths (Sprint 1). Sprint 2: export as an image
// and upload to Supabase Storage.

import { useRef, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors } from "../../constants/theme";
import type { Stroke } from "../../state/walkSession";

type Props = { strokes: Stroke[]; onChange: (strokes: Stroke[]) => void };

export default function DrawPad({ strokes, onChange }: Props) {
  const [live, setLive] = useState("");
  const liveRef = useRef("");
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        liveRef.current = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        setLive(liveRef.current);
      },
      onPanResponderMove: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        liveRef.current += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        setLive(liveRef.current);
      },
      onPanResponderRelease: () => {
        if (liveRef.current) onChangeRef.current([...strokesRef.current, { d: liveRef.current }]);
        liveRef.current = "";
        setLive("");
      },
    }),
  ).current;

  return (
    <View
      style={styles.pad}
      {...pan.panHandlers}
      accessible
      accessibilityLabel={`Drawing area. ${strokes.length} strokes drawn.`}
      accessibilityHint="Draw with your finger"
    >
      <Svg style={StyleSheet.absoluteFill}>
        {strokes.map((s, i) => (
          <Path key={i} d={s.d} stroke={colors.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {live ? <Path d={live} stroke={colors.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </Svg>
    </View>
  );
}

/** Small, non-interactive preview of a saved drawing. */
export function DrawingThumb({ strokes, height = 64 }: { strokes: Stroke[]; height?: number }) {
  return (
    <View style={{ height, overflow: "hidden" }} accessibilityLabel="Your drawing">
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 360" preserveAspectRatio="xMinYMin meet">
        {strokes.map((s, i) => (
          <Path key={i} d={s.d} stroke={colors.ink} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, minHeight: 240 },
});
