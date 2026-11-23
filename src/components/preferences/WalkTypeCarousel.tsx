// src/components/preferences/WalkTypeCarousel.tsx — WALK TYPE:
//   [<]  [ TITLE / icon / description ]  [>]
//          ▬ ▬ ▬ ▬   position bars (active brown, others rose)
// The arrows wrap around. Card copy and icons come from WALK_TYPES.

import { Feather, Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { WALK_TYPES, type WalkType, type WalkTypeIcon } from "../../config/walkTypes";
import { colors, radius, space } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";

type Props = { value: WalkType; onChange: (type: WalkType) => void };

export default function WalkTypeCarousel({ value, onChange }: Props) {
  const text = useText();
  const n = WALK_TYPES.length;
  const index = Math.max(0, WALK_TYPES.findIndex((t) => t.id === value));
  const current = WALK_TYPES[index];
  const go = (delta: -1 | 1) => onChange(WALK_TYPES[(index + delta + n) % n].id);

  return (
    <View>
      <View style={styles.row}>
        <ActionButton
          accessibilityLabel="Previous walk type"
          icon={<Feather name="chevron-left" size={22} color={colors.white} />}
          onPress={() => go(-1)}
          style={styles.arrow}
        />
        <View
          style={styles.card}
          accessible
          accessibilityLabel={`${current.title}, ${index + 1} of ${n}. ${current.description}`}
        >
          {/* One line, shrinking at large text sizes instead of splitting the word */}
          <Text style={[text.prefHeading, styles.center]} numberOfLines={1} adjustsFontSizeToFit>
            {current.title}
          </Text>
          <Icon icon={current.icon} />
          <Text style={[text.body, styles.center]}>{current.description}</Text>
        </View>
        <ActionButton
          accessibilityLabel="Next walk type"
          icon={<Feather name="chevron-right" size={22} color={colors.white} />}
          onPress={() => go(1)}
          style={styles.arrow}
        />
      </View>
      <View style={styles.bars}>
        {WALK_TYPES.map((t, i) => (
          <View key={t.id} style={[styles.bar, i === index && styles.barActive]} />
        ))}
      </View>
    </View>
  );
}

function Icon({ icon }: { icon: WalkTypeIcon }) {
  return icon.family === "Ionicons"
    ? <Ionicons name={icon.name} size={64} color={colors.brown} />
    : <Feather name={icon.name} size={56} color={colors.brown} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 46, height: 46 },
  card: {
    width: 199, minHeight: 190, paddingHorizontal: space.md, paddingVertical: space.lg,
    borderWidth: 2, borderColor: colors.brown, borderRadius: radius.action,
    alignItems: "center", justifyContent: "space-between", gap: space.md,
  },
  center: { textAlign: "center" },
  bars: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 10 },
  bar: { width: 30, height: 3, backgroundColor: colors.rose },
  barActive: { backgroundColor: colors.brown },
});
