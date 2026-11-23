// src/components/preferences/WalkTypeCarousel.tsx — WALK TYPE:
//   [<]  [ TITLE / icon / description ]  [>]
//          ▬ ▬ ▬ ▬   position bars (active brown, others rose)
// The arrows wrap around. The card's content pans the way you pressed (> slides
// left, < slides right) on a spring, with motion blur on the icon (see
// SpringSlots for why it stays smooth). Rapid taps
// keep flowing instead of restarting. Copy and icons come from WALK_TYPES.

import { Feather, Ionicons } from "@expo/vector-icons";
import { memo, useEffect, useState } from "react";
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

export default memo(function WalkTypeCarousel({ value, onChange }: Props) {
  const text = useText();
  // Unbounded position on the strip; the walk type is position mod 4, so
  // wrapping around keeps moving the same direction.
  const [position, setPosition] = useState(() => indexOf(value));
  const index = wrap(position);
  const current = WALK_TYPES[index];
  const titleHeight = text.prefHeading.lineHeight ?? 24;
  const descriptionHeight = 2 * (text.cardDescription.lineHeight ?? 19);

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
              // Fixed-height text boxes, so trail copies (icon only, no text to
              // lay out) line their icon up exactly with the real one.
              return (
                <View style={styles.slot}>
                  <View style={{ height: titleHeight }}>
                    {!ghost && (
                      <Text style={[text.prefHeading, styles.center]} numberOfLines={1} adjustsFontSizeToFit>
                        {type.title}
                      </Text>
                    )}
                  </View>
                  <Icon icon={type.icon} />
                  <View style={{ height: descriptionHeight }}>
                    {!ghost && (
                      <Text style={[text.cardDescription, styles.center]} numberOfLines={2} adjustsFontSizeToFit>
                        {type.description}
                      </Text>
                    )}
                  </View>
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
});

function Icon({ icon }: { icon: WalkTypeIcon }) {
  return icon.family === "Ionicons"
    ? <Ionicons name={icon.name} size={64} color={colors.brown} style={styles.icon} />
    : <Feather name={icon.name} size={56} color={colors.brown} style={styles.icon} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 46, height: 46 },
  card: {
    width: CARD_WIDTH, borderWidth: CARD_BORDER, borderColor: colors.brown, borderRadius: radius.action,
  },
  slot: {
    minHeight: 186, paddingHorizontal: space.md, paddingVertical: space.lg,
    alignItems: "stretch", justifyContent: "space-between", gap: space.md,
  },
  center: { textAlign: "center" },
  icon: { alignSelf: "center" },
  bars: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 10 },
  bar: { width: 30, height: 3, backgroundColor: colors.rose },
  barActive: { backgroundColor: colors.brown },
});
