import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ComingSoonPopup from "../components/ComingSoonPopup";
import { SegmentedControl } from "../components/SegmentedControl";
import { colors, fonts } from "../constants/theme";
import { displayCapsOffset } from "../lib/fontMetrics";
import { setTextSize, useTextSize, type TextSize } from "../lib/textSize";
import { setWalkSetting, useWalkSettings } from "../lib/walkSettings";

type Distance = "miles" | "km";
type ReflectionMode = "writing" | "speaking";

const TEXT_SIZE_GLYPH: Record<TextSize, number> = { small: 13, medium: 17.5, large: 22 };

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Local placeholder state; move to a shared store when other screens need it.
  // Shared with the walk screen (buzz at checkpoints works; spoken directions is next).
  const { spokenDirections, buzzAtCheckpoints } = useWalkSettings();
  const setSpokenDirections = (v: boolean) => setWalkSetting("spokenDirections", v);
  const setBuzzAtCheckpoints = (v: boolean) => setWalkSetting("buzzAtCheckpoints", v);
  const [distance, setDistance] = useState<Distance>("miles");
  const [reflectionMode, setReflectionMode] = useState<ReflectionMode>("writing");
  const textSize = useTextSize(); // shared: changes text size across the walk + pages
  const [comingSoon, setComingSoon] = useState<string | null>(null);
  const [keepRecordings, setKeepRecordings] = useState(true);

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
        <Text style={styles.title}>Settings</Text>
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
        onChange={setSpokenDirections}
        tight
      />
      <ToggleRow
        title="Buzz at checkpoints"
        subtitle="A gentle vibration when you arrive"
        value={buzzAtCheckpoints}
        onChange={setBuzzAtCheckpoints}
      />
      <Row title="Distance">
        <SegmentedControl
          segmentWidth={70.75}
          value={distance}
          onChange={setDistance}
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
          value={reflectionMode}
          onChange={setReflectionMode}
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
        onChange={setKeepRecordings}
        tight
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => setComingSoon("Deleting reflections")}
        style={({ pressed }) => [styles.deleteLink, pressed && styles.pressed]}
      >
        <Text style={styles.deleteText}>Delete all reflections...</Text>
      </Pressable>

      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.doneButton, pressed && styles.pressed]}
      >
        <Text style={styles.doneText}>DONE</Text>
      </Pressable>
    </ScrollView>
    {comingSoon && <ComingSoonPopup feature={comingSoon} onClose={() => setComingSoon(null)} />}
    </View>
  );
}

function SectionLabel({ children, first }: { children: string; first?: boolean }) {
  return <Text style={[styles.sectionLabel, first && { marginTop: 33.5 }]}>{children}</Text>;
}

// `tight` = first row right under a section label (smaller gap than between rows).
function Row({ title, children, tight }: { title: string; children: ReactNode; tight?: boolean }) {
  return (
    <View style={[styles.row, tight && styles.rowTight]}>
      <Text style={styles.rowTitle}>{title}</Text>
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
  return (
    <View style={[styles.row, tight && styles.rowTight]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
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
