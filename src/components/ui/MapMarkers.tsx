// src/components/ui/MapMarkers.tsx — markers shared by the walk map and the
// Preferences map (design system "Checkpoint markers and route"):
//   PawMarker: you are here / walk start (lime circle, ink outline, paw)
//   EndPin:    the chosen walk end (lime teardrop, ink outline and dot)

import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { colors, size } from "../../constants/theme";
import { Paw } from "./Letters";

/** The paw marker. Place it with anchor "center". */
export function PawMarker() {
  return (
    <View style={styles.paw} accessibilityLabel="You are here">
      <Paw size={18} />
    </View>
  );
}

/** Lime teardrop pin, `size` tall (default size.endPinH). Its tip is the point; place it with anchor "bottom". */
export function EndPin({ size: h = size.endPinH }: { size?: number }) {
  const w = (h * size.endPinW) / size.endPinH;
  return (
    <Svg width={w} height={h} viewBox="0 0 30 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path
        d="M15 38.5 C11 33.5 2 23.5 2 14.5 A13 13 0 0 1 28 14.5 C28 23.5 19 33.5 15 38.5 Z"
        fill={colors.green}
        stroke={colors.ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Circle cx={15} cy={14.5} r={4} fill={colors.green} stroke={colors.ink} strokeWidth={2.5} />
    </Svg>
  );
}

const Y = size.pawPin;

const styles = StyleSheet.create({
  paw: {
    width: Y, height: Y, borderRadius: Y / 2, backgroundColor: colors.green, borderWidth: 2, borderColor: colors.ink,
    alignItems: "center", justifyContent: "center",
  },
});
