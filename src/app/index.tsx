// src/app/index.tsx — dev menu: jump to any screen while we build.
// Not part of the design; the real app will open on the landing screen.

import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PairModal } from "../components/PairModal";
import { colors, fonts, radius, space, text } from "../constants/theme";
import { getPairedCode, useMyPairCode, usePairedCode } from "../lib/pairing";
import { cancelStart, publishStart, subscribeStart, useSyncStatus } from "../lib/sync";

// Walk and Settings open from the landing screen (GO and the gear button).
const SCREENS: { side: "left" | "right"; label: string; href: Href }[] = [
  { side: "left", label: "Left screen", href: "/landing" },
  { side: "right", label: "Right screen", href: "/blank" },
];
const HREF = { left: "/landing", right: "/blank" } as const;

export default function DevMenu() {
  const router = useRouter();
  const [pairOpen, setPairOpen] = useState(false);
  const pairCode = usePairedCode();
  const myCode = useMyPairCode();
  const { peer } = useSyncStatus();

  // Once the phones are connected, each shows only its own side: the phone
  // that entered a code is the LEFT phone, the one whose code was entered is
  // the RIGHT phone. Before connecting, show both.
  const side = peer ? (pairCode ? "left" : "right") : null;
  const screens = side ? SCREENS.filter((s) => s.side === side) : SCREENS;

  // START on the other phone → open this phone's side too. Only while the dev
  // menu is showing, so it can never pull a phone out of a walk in progress.
  // Listens even before this phone's status says "Connected", in case the
  // other phone saw the connection first.
  useFocusEffect(
    useCallback(() => {
      cancelStart(); // back on the dev menu: stop asking the other phone to start
      return subscribeStart(() => router.push(getPairedCode() ? HREF.left : HREF.right));
    }, [router]),
  );

  const open = (href: Href) => {
    if (side) publishStart(); // connected: bring the other phone along (repeats until it answers)
    router.push(href);
  };

  return (
    <View style={styles.container}>
      <ConnectionStatus />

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

      {/* Left phone: enter the code shown on the right phone's screen */}
      <Pressable
        onPress={() => setPairOpen(true)}
        style={styles.button}
        accessibilityRole="button"
        accessibilityHint="Enter the code shown on the right screen's phone"
      >
        <Text style={styles.buttonText}>{pairCode ? `Paired · ${pairCode}` : "Pair phones"}</Text>
      </Pressable>

      {!side && <Text style={[text.caption, styles.manualHint]}>Or view a screen on this phone only:</Text>}

      {screens.map(({ label: screenLabel, href }) => (
        // Connected: this phone's one button is START (opens both phones).
        <Pressable
          key={screenLabel}
          onPress={() => open(href)}
          style={[styles.button, styles.outlineButton]}
          accessibilityRole="button"
          accessibilityLabel={side ? `Start: open ${screenLabel.toLowerCase()} on both phones` : screenLabel}
        >
          <Text style={[styles.buttonText, { color: colors.ink }]}>{side ? "Start" : screenLabel}</Text>
        </Pressable>
      ))}

      <PairModal visible={pairOpen} onClose={() => setPairOpen(false)} />
    </View>
  );
}

/** Live "are the two phones linked?" card (Realtime presence, see lib/sync.ts). */
function ConnectionStatus() {
  const { server, peer } = useSyncStatus();
  const paired = usePairedCode();

  const { color, title } =
    server === "error"
      ? { color: colors.sealRed, title: "Can't reach Supabase" }
      : server === "connecting"
        ? { color: colors.muted, title: "Connecting…" }
        : peer
          ? { color: colors.okGreen, title: "Connected to the other phone" }
          : paired
            ? { color: colors.rose, title: "Waiting for the other phone…" }
            : { color: colors.muted, title: "Not connected yet" };

  return (
    <View
      style={[styles.status, { borderColor: color }]}
      accessible
      accessibilityLabel={title}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.statusTitle}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    width: "86%",
    padding: space.md,
    borderWidth: 2,
    borderRadius: radius.control,
    backgroundColor: colors.cream,
    marginBottom: space.sm,
  },
  dot: { width: 14, height: 14, borderRadius: radius.round },
  statusTitle: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink },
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
    backgroundColor: colors.night, // darkest shade: the main action
  },
  codeBox: { alignItems: "center", gap: space.xs, marginBottom: space.lg, paddingHorizontal: space.xl },
  code: { fontFamily: fonts.serif, fontSize: 44, letterSpacing: 10, color: colors.brown },
  codeHint: { color: colors.gray, fontSize: 13, textAlign: "center" },
  manualHint: { marginTop: space.md, marginBottom: -space.sm, textAlign: "center" },
  outlineButton: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: colors.ink,
  },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.sansBold },
});
