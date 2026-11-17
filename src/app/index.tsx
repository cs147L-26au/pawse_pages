// src/app/index.tsx — dev menu: jump to any screen while we build.
// Not part of the design; the real app will open on the landing screen.

import { Link, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PairModal } from "../components/PairModal";
import { colors, fonts, radius, space, text } from "../constants/theme";
import { useMyPairCode, usePairedCode } from "../lib/pairing";

// Walk and Settings open from the landing screen (GO and the gear button).
const SCREENS: { label: string; href: Href }[] = [
  { label: "Left screen", href: "/landing" },
  { label: "Right screen", href: "/blank" },
];

export default function DevMenu() {
  const [pairOpen, setPairOpen] = useState(false);
  const pairCode = usePairedCode();
  const myCode = useMyPairCode();

  return (
    <View style={styles.container}>
      {/* Right phone: this code goes into the left phone's "Pair phones" */}
      <View
        style={styles.codeBox}
        accessible
        accessibilityLabel={`This phone's pair code: ${myCode.split("").join(" ")}`}
      >
        <Text style={text.overline}>This phone's code</Text>
        <Text style={styles.code}>{myCode}</Text>
        <Text style={[text.body, styles.codeHint]}>
          Right phone: enter this on the left phone, then open Right screen.
        </Text>
      </View>

      {SCREENS.map(({ label, href }) => (
        <Link key={label} href={href} asChild>
          <Pressable style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>{label}</Text>
          </Pressable>
        </Link>
      ))}

      {/* Left phone: enter the code shown on the right phone's screen */}
      <Pressable
        onPress={() => setPairOpen(true)}
        style={[styles.button, styles.pairButton]}
        accessibilityRole="button"
        accessibilityHint="Enter the code shown on the right screen's phone"
      >
        <Text style={[styles.buttonText, { color: colors.ink }]}>
          {pairCode ? `Paired · ${pairCode}` : "Pair phones"}
        </Text>
      </Pressable>

      <PairModal visible={pairOpen} onClose={() => setPairOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    backgroundColor: colors.white,
  },
  button: {
    width: 200,
    paddingVertical: 14,
    borderRadius: radius.control,
    alignItems: "center",
    backgroundColor: colors.ink,
  },
  codeBox: { alignItems: "center", gap: space.xs, marginBottom: space.lg, paddingHorizontal: space.xl },
  code: { fontFamily: fonts.serif, fontSize: 44, letterSpacing: 10, color: colors.brown },
  codeHint: { color: colors.gray, fontSize: 13, textAlign: "center" },
  pairButton: {
    marginTop: space.lg,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.sansBold },
});
