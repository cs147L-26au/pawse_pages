// src/components/ui/Popup.tsx — design system pop-up: brown panel, white serif
// title, cream inner card with Source Serif text, optional green tint note,
// then actions. Used for: close the book, checkpoint letters, opened letter,
// end walk, how reflecting works.

import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, text } from "../../constants/theme";

export function Popup({ title, subtitle, children }: { title?: string; subtitle?: string; children: ReactNode }) {
  return (
    <View style={styles.scrim} pointerEvents="box-none">
      <View style={styles.panel} accessibilityViewIsModal accessible={false}>
        {title && <Text style={text.popupTitle} accessibilityRole="header">{title}</Text>}
        {subtitle && <Text style={[text.caption, styles.subtitle]}>{subtitle}</Text>}
        {children}
      </View>
    </View>
  );
}

/** Cream card inside a pop-up. */
export function PopupCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

/** Green tint note ("Reflect on the right at each checkpoint."). */
export function TintNote({ children }: { children: string }) {
  return (
    <View style={styles.tint}>
      <Text style={[text.body, { textAlign: "center" }]}>{children}</Text>
    </View>
  );
}

export function PopupActions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  scrim: {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(31,24,22,0.35)",
    alignItems: "center", justifyContent: "center", paddingHorizontal: 24,
  },
  panel: {
    width: "100%", maxWidth: 340, backgroundColor: colors.brown, borderRadius: radius.none,
    paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: space.lg, gap: space.md,
  },
  subtitle: { color: colors.white, textAlign: "center", marginTop: -6 },
  card: {
    backgroundColor: colors.cream, borderRadius: radius.control, padding: space.md, gap: space.md,
  },
  tint: { backgroundColor: colors.tint, paddingVertical: 10, paddingHorizontal: space.md },
  actions: { alignItems: "center", gap: space.md, paddingTop: space.xs },
});
