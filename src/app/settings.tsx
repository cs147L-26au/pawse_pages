import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import type { TextStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "../components/SegmentedControl";
import { colors, fonts } from "../constants/theme";
import { deleteAllReflections } from "../lib/db";
import { getTesterSession } from "../lib/pairing";
import { displayCapsOffset } from "../lib/fontMetrics";
import { setTextSize, type TextSize, TEXT_SCALE, useTextSize } from "../lib/textSize";
import { setSettings, useSettings, type DistanceUnit, type ReflectStart } from "../state/settings";

const TEXT_SIZE_GLYPH: Record<TextSize, number> = { small: 13, medium: 17.5, large: 22 };


// Settings follows the Text size setting too (it isn't built on useText()).
function useScale() {
  return TEXT_SCALE[useTextSize()];
}
const sz = (style: TextStyle, k: number): TextStyle | null =>
  k === 1 ? null : { fontSize: (style.fontSize ?? 14) * k, ...(style.lineHeight ? { lineHeight: style.lineHeight * k } : null) };

export default function SettingsScreen() {
  const k = useScale();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Shared with the paired phone (src/state/settings.ts).
  const { spokenDirections, buzzAtCheckpoints, distance, reflectStart, textSize, keepRecordings } = useSettings();
  const [deleting, setDeleting] = useState(false);

  // Hides this tester's reflections from Past Pages (see deleteAllReflections in lib/db.ts).
  const confirmDelete = () =>
    Alert.alert(
      "Delete all reflections?",
      "Every saved reflection will be removed from Past Pages. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete all",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              const n = await deleteAllReflections(getTesterSession());
              Alert.alert("Reflections deleted", n === 1 ? "1 reflection was deleted." : `${n} reflections were deleted.`);
            } catch (e) {
              console.warn("[settings] delete reflections failed", e);
              Alert.alert("Couldn't delete your reflections", "Check your internet connection and try again.");
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );

  return (
    <View style={{ flex: 1 }}>
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 38, paddingBottom: insets.bottom + 20.5 },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, sz(styles.title, k)]}>Settings</Text>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Close settings"
          style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
        >
          <Feather name="x" size={34} color={colors.white} />
        </Pressable>
      </View>

      <SectionLabel first>WALK</SectionLabel>
      <ToggleRow
        title="Spoken directions"
        subtitle="Hear turns so you can keep the book closed"
        value={spokenDirections}
        onChange={(v) => setSettings({ spokenDirections: v })}
        tight
      />
      <ToggleRow
        title="Buzz at checkpoints"
        subtitle="A gentle vibration when you arrive"
        value={buzzAtCheckpoints}
        onChange={(v) => setSettings({ buzzAtCheckpoints: v })}
      />
      <Row title="Distance">
        <SegmentedControl
          segmentWidth={70.75}
          value={distance}
          onChange={(v: DistanceUnit) => setSettings({ distance: v })}
          options={[
            { value: "miles", label: "MILES" },
            { value: "km", label: "KM" },
          ]}
        />
      </Row>

      <Divider />

      <SectionLabel>REFLECTING</SectionLabel>
      <Row title="Start reflections by" tight>
        <SegmentedControl
          segmentWidth={85.75}
          value={reflectStart}
          onChange={(v: ReflectStart) => setSettings({ reflectStart: v })}
          options={[
            { value: "writing", label: "WRITING" },
            { value: "speaking", label: "SPEAKING" },
          ]}
        />
      </Row>
      <Row title="Text size">
        <SegmentedControl
          segmentWidth={45}
          value={textSize}
          onChange={setTextSize}
          options={(Object.keys(TEXT_SIZE_GLYPH) as TextSize[]).map((size) => ({
            value: size,
            accessibilityLabel: `${size} text`,
            label: (selected: boolean) => {
              const fontSize = TEXT_SIZE_GLYPH[size];
              return (
                <Text
                  style={[
                    styles.textSizeGlyph,
                    {
                      fontSize,
                      color: selected ? colors.white : colors.brown,
                      transform: [{ translateY: displayCapsOffset(fontSize) }],
                    },
                  ]}
                >
                  A
                </Text>
              );
            },
          }))}
        />
      </Row>

      <Divider wide />

      <SectionLabel>YOUR PAGES</SectionLabel>
      <ToggleRow
        title="Keep voice recordings"
        subtitle="Save the audio along with your transcript"
        value={keepRecordings}
        onChange={(v) => setSettings({ keepRecordings: v })}
        tight
      />

      <Pressable
        accessibilityRole="button"
        onPress={confirmDelete}
        disabled={deleting}
        accessibilityState={{ disabled: deleting }}
        style={({ pressed }) => [styles.deleteLink, (pressed || deleting) && styles.pressed]}
      >
        <Text style={[styles.deleteText, sz(styles.deleteText, k)]}>Delete all reflections...</Text>
      </Pressable>

      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.doneButton, pressed && styles.pressed]}
      >
        <Text style={[styles.doneText, sz(styles.doneText, k)]}>DONE</Text>
      </Pressable>
    </ScrollView>
    </View>
  );
}

function SectionLabel({ children, first }: { children: string; first?: boolean }) {
  const k = useScale();
  return <Text style={[styles.sectionLabel, sz(styles.sectionLabel, k), first && { marginTop: 33.5 }]}>{children}</Text>;
}

// `tight` = first row right under a section label (smaller gap than between rows).
function Row({ title, children, tight }: { title: string; children: ReactNode; tight?: boolean }) {
  const k = useScale();
  return (
    <View style={[styles.row, tight && styles.rowTight]}>
      <Text style={[styles.rowTitle, sz(styles.rowTitle, k)]}>{title}</Text>
      {children}
    </View>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  tight,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (v: boolean) => void;
  tight?: boolean;
}) {
  const k = useScale();
  return (
    <View style={[styles.row, tight && styles.rowTight]}>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, sz(styles.rowTitle, k)]}>{title}</Text>
        <Text style={[styles.rowSubtitle, sz(styles.rowSubtitle, k)]}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.okGreen, false: colors.brown }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.brown}
        accessibilityLabel={title}
      />
    </View>
  );
}

function Divider({ wide }: { wide?: boolean }) {
  return <View style={[styles.divider, wide && { marginTop: 24 }]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, paddingHorizontal: 28 },
  header: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontFamily: fonts.serif, fontSize: 36, color: colors.ink },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brown,
  },
  sectionLabel: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.gray,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginTop: 19,
  },
  rowTight: { marginTop: 13 },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.ink },
  rowSubtitle: { fontFamily: fonts.sans, fontSize: 13, color: colors.gray },
  textSizeGlyph: { fontFamily: fonts.serif, includeFontPadding: false },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 22,
    marginBottom: 19,
  },
  deleteLink: { alignSelf: "flex-start", marginTop: 33 },
  deleteText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.sealRed,
    textDecorationLine: "underline",
  },
  doneButton: {
    marginTop: "auto",
    height: 47.5,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brown,
  },
  doneText: { fontFamily: fonts.sansBold, fontSize: 15, color: colors.white },
  pressed: { opacity: 0.8 },
});
