// src/components/PairModal.tsx — left phone: type the code shown on the right
// phone to pair them. Styling comes from src/constants/theme.ts.

import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, fonts, radius, space, text } from "../constants/theme";
import { PAIR_CODE_LENGTH, isValidPairCode, setPairedCode, usePairedCode } from "../lib/pairing";

export function PairModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const paired = usePairedCode();
  const [code, setCode] = useState("");

  // Start empty each time it opens.
  useEffect(() => {
    if (visible) setCode("");
  }, [visible]);

  const pair = () => {
    if (!isValidPairCode(code)) return;
    setPairedCode(code);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={text.title}>Pair with right screen</Text>
          <Text style={[text.body, styles.hint]}>
            {paired
              ? `Paired with ${paired}. Enter a new code to switch.`
              : "Open the right screen on the other phone and type the code it shows."}
          </Text>

          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.replace(/[^0-9]/g, "").slice(0, PAIR_CODE_LENGTH))}
            onSubmitEditing={pair}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={PAIR_CODE_LENGTH}
            autoFocus
            placeholder="0000"
            placeholderTextColor={colors.gray}
            accessibilityLabel="Pair code"
            style={styles.input}
          />

          <View style={styles.actions}>
            {paired ? (
              <Pressable
                onPress={() => {
                  setPairedCode(null);
                  onClose();
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
              >
                <Text style={[styles.buttonText, { color: colors.sealRed }]}>UNPAIR</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
              >
                <Text style={[styles.buttonText, { color: colors.brown }]}>CANCEL</Text>
              </Pressable>
            )}
            <Pressable
              onPress={pair}
              disabled={!isValidPairCode(code)}
              accessibilityRole="button"
              accessibilityState={{ disabled: !isValidPairCode(code) }}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                (!isValidPairCode(code) || pressed) && styles.pressed,
              ]}
            >
              <Text style={[styles.buttonText, { color: colors.white }]}>PAIR</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: space.xl,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  card: { padding: space.xl, borderRadius: radius.control, backgroundColor: colors.cream, gap: space.md },
  hint: { color: colors.gray },
  input: {
    fontFamily: fonts.serif,
    fontSize: 44,
    letterSpacing: 12,
    textAlign: "center",
    color: colors.ink,
    paddingVertical: space.sm,
    borderBottomWidth: 2,
    borderBottomColor: colors.brown,
  },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: space.md, marginTop: space.sm },
  button: {
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.control,
    alignItems: "center",
  },
  primary: { backgroundColor: colors.brown },
  secondary: { backgroundColor: "transparent" },
  buttonText: { fontFamily: fonts.sansBold, fontSize: 14, letterSpacing: 0.7 },
  pressed: { opacity: 0.5 },
});
