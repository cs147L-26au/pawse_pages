// src/components/ComingSoonPopup.tsx — shown when a page isn't built yet
// (Pages, Preferences, Delete all reflections…), so taps never do nothing.

import { Text } from "react-native";

import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Popup, PopupActions, PopupCard, TintNote } from "./ui/Popup";

export default function ComingSoonPopup({ feature, onClose }: { feature: string; onClose: () => void }) {
  const text = useText();
  return (
    <Popup title="Work in progress">
      <PopupCard>
        <Text style={text.body}>{feature} isn't ready yet. We're building it for the next version of Pawse & Pages.</Text>
        <TintNote>Thanks for your patience!</TintNote>
      </PopupCard>
      <PopupActions>
        <Button label="Okay" variant="white" size="compact" onPress={onClose} />
      </PopupActions>
    </Popup>
  );
}
