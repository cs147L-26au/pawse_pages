// src/components/HowItWorksPopup.tsx — design system "How reflecting works" pop-up.

import { Text } from "react-native";

import { fonts, text as baseText } from "../constants/theme";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Popup, PopupActions, PopupCard, TintNote } from "./ui/Popup";

export default function HowItWorksPopup({ onClose }: { onClose: () => void }) {
  const text = useText();
  return (
    <Popup title="How reflecting works">
      <PopupCard>
        <Text style={text.body}>
          <Text style={{ fontFamily: fonts.bodySemi }}>Draw</Text> with your finger or a stylus.{"\n"}
          <Text style={{ fontFamily: fonts.bodySemi }}>Speak</Text> and your words appear as text.
        </Text>
        <TintNote>Use one mode per entry. After saving, you can switch.</TintNote>
      </PopupCard>
      <PopupActions>
        <Button label="Got it" variant="white" size="compact" onPress={onClose} />
      </PopupActions>
    </Popup>
  );
}
