// src/components/OnboardingPopup.tsx — "How Pawse & Pages works", shown the
// first time the cover opens each time the app starts (peer feedback: people
// weren't sure why there are two screens or how a walk works).
// Three short steps in the design-system pop-up; SKIP or NEXT / START.

import { useState } from "react";
import { Text, View } from "react-native";

import { colors, space } from "../constants/theme";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Popup, PopupActions, PopupCard, TintNote } from "./ui/Popup";

const STEPS = [
  {
    title: "A booklet for your walk",
    body: "Pawse & Pages opens like a book. The left page guides your walk on the map. The right page is where you reflect.",
    note: "In this prototype, each page is its own phone.",
  },
  {
    title: "Pause at checkpoints",
    body: "At each checkpoint, two letters arrive. Pick one to read a nature fact and a reflection prompt.",
    note: "Reflect on the right page by drawing or speaking.",
  },
  {
    title: "Close the book and walk",
    body: "Your walk keeps going with the book closed. It buzzes when you reach the next checkpoint.",
    note: "At the end, see your time outside and your pages.",
  },
];

// Once per app launch (no saved storage yet), so it doesn't reappear after every walk.
let seenThisLaunch = false;

export default function OnboardingPopup() {
  const text = useText();
  const [step, setStep] = useState(seenThisLaunch ? -1 : 0);
  if (step < 0) return null;

  const close = () => {
    seenThisLaunch = true;
    setStep(-1);
  };
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <Popup title={s.title} subtitle={`${step + 1} of ${STEPS.length}`}>
      <PopupCard>
        <Text style={text.body}>{s.body}</Text>
        <TintNote>{s.note}</TintNote>
      </PopupCard>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: space.sm }}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {STEPS.map((_, i) => (
          <View key={i} style={{ width: 8, height: 8, borderRadius: 4,
            backgroundColor: i === step ? colors.green : colors.clay }} />
        ))}
      </View>
      <PopupActions>
        <Button label={last ? "Start" : "Next"} variant="white" size="compact"
          onPress={() => (last ? close() : setStep(step + 1))} />
        {!last && (
          <Text style={[text.link, { color: colors.white }]} accessibilityRole="button" onPress={close}>Skip</Text>
        )}
      </PopupActions>
    </Popup>
  );
}
