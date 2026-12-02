// src/components/ui/Popup.tsx — design system pop-up: raised brown shell
// (12 corners, popup shadow) over a 45% brown scrim, white serif title, cream
// inset with Source Serif copy, optional lime callout, then actions.
// Used for: close the book, checkpoint letters, opened letter, walk summary,
// end walk, how reflecting works.

import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, overlay, radius, shadow, space, text as baseText } from "../../constants/theme";
import { useText } from "../../lib/textSize";

export function Popup({ title, subtitle, children }: { title?: string; subtitle?: string; children: ReactNode }) {
  const text = useText();
  const insets = useSafeAreaInsets();
  // Stays inside the safe area and scrolls when it's taller than the screen
  // (e.g. at Large text), instead of running into the footer.
  return (
    <View style={[styles.scrim, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg }]}>
      <View style={[styles.panel, shadow.popup]} accessibilityViewIsModal>
        <ScrollView bounces={false} showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.panelContent}>
          {title && <Text style={text.popupTitle} accessibilityRole="header">{title}</Text>}
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

/** Cream inset inside a pop-up. */
export function PopupCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

/** Lime callout ("Reflect on the right at each checkpoint.", the prompt). */
export function TintNote({ children }: { children: string }) {
  const text = useText();
  return (
    <View style={styles.tint}>
      <Text style={[text.body, { textAlign: "center" }]}>{children}</Text>
    </View>
  );
}

/** Hairline divider inside a pop-up inset. */
export function Hairline() {
  return <View style={styles.hairline} />;
}

export function PopupActions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  scrim: {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: overlay.walkScrim,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 24,
  },
  panel: {
    width: "100%", maxWidth: 354, maxHeight: "100%", backgroundColor: colors.brown, borderRadius: radius.popup,
  },
  panelContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20, gap: space.lg },
  subtitle: { fontFamily: baseText.caption.fontFamily, fontSize: 13, color: colors.white, textAlign: "center", marginTop: -6 },
  card: { backgroundColor: colors.cream, padding: space.lg, gap: space.md },
  tint: { backgroundColor: colors.green, paddingVertical: space.md, paddingHorizontal: space.lg },
  hairline: { height: 1, backgroundColor: colors.border },
  actions: { alignItems: "center", gap: space.lg },
});
