// src/components/preferences/WalkTypeCarousel.tsx — WALK TYPE:
//   [<]  [ TITLE / icon / description ]  [>]
//          ▬ ▬ ▬ ▬   position bars (active brown, others rose)
// The arrows wrap around. The card's content pans the way you pressed (> slides
// left, < slides right) on a spring, with motion blur on the icon. Rapid taps
// keep flowing instead of restarting. Copy and icons come from WALK_TYPES.

import { Feather, Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { WALK_TYPES, type WalkType, type WalkTypeIcon } from "../../config/walkTypes";
import { colors, radius, space } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";
import SpringSlots from "../ui/SpringSlots";

type Props = { value: WalkType; onChange: (type: WalkType) => void };

const CARD_WIDTH = 199;
const CARD_BORDER = 2;
const SLOT_WIDTH = CARD_WIDTH - 2 * CARD_BORDER;
const n = WALK_TYPES.length;
const wrap = (p: number) => ((p % n) + n) % n;
const indexOf = (type: WalkType) => Math.max(0, WALK_TYPES.findIndex((t) => t.id === type));

export default function WalkTypeCarousel({ value, onChange }: Props) {
  const text = useText();
  // Unbounded position on the strip; the walk type is position mod 4, so
  // wrapping around keeps moving the same direction.
  const [position, setPosition] = useState(() => indexOf(value));
  const index = wrap(position);
  const current = WALK_TYPES[index];

  // Follow a value set from outside (e.g. loaded preferences).
  useEffect(() => {
    if (wrap(position) !== indexOf(value)) setPosition(indexOf(value));
  }, [value, position]);

  const go = (delta: -1 | 1) => {
    const next = position + delta;
    setPosition(next);
    onChange(WALK_TYPES[wrap(next)].id);
  };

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
          <SpringSlots
            position={position}
            extent={SLOT_WIDTH}
            axis="x"
            style={{ width: SLOT_WIDTH }}
            renderSlot={(p, ghost) => {
              const type = WALK_TYPES[wrap(p)];
              // Trail copies blur only the icon; text keeps its layout but stays hidden.
              const hidden = ghost ? styles.hidden : null;
              return (
                <View style={styles.slot}>
                  <Text style={[text.prefHeading, styles.center, hidden]} numberOfLines={1} adjustsFontSizeToFit>
                    {type.title}
                  </Text>
                  <Icon icon={type.icon} />
                  <Text style={[text.cardDescription, styles.center, hidden]} numberOfLines={2} adjustsFontSizeToFit>
                    {type.description}
                  </Text>
                </View>
              );
            }}
          />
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
    width: CARD_WIDTH, borderWidth: CARD_BORDER, borderColor: colors.brown, borderRadius: radius.action,
  },
  slot: {
    minHeight: 186, paddingHorizontal: space.md, paddingVertical: space.lg,
    alignItems: "center", justifyContent: "space-between", gap: space.md,
  },
  center: { textAlign: "center" },
  hidden: { opacity: 0 },
  bars: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 10 },
  bar: { width: 30, height: 3, backgroundColor: colors.rose },
  barActive: { backgroundColor: colors.brown },
});
