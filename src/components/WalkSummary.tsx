// src/components/WalkSummary.tsx — design system "Walk Summary popup":
// dark pop-up over the map, cream result panel, lime reflection count,
// solid white VIEW REFLECTIONS and outlined DONE. Fed live walk metrics.

import { Text, View } from "react-native";

import { fonts, space, text as baseText } from "../constants/theme";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Popup, PopupCard, TintNote } from "./ui/Popup";

type Props = {
  placeLabel: string;
  minutes: number;
  reflections: number;
  onViewReflections: () => void;
  onDone: () => void;
};

export default function WalkSummary({ placeLabel, minutes, reflections, onViewReflections, onDone }: Props) {
  const text = useText();
  return (
    <Popup title="Summary" subtitle={`walk near ${placeLabel}`}>
      <PopupCard>
        <Text style={text.body} accessibilityLabel={`${minutes} minutes spent for yourself in nature`}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 30, lineHeight: 33 }}>{minutes}</Text>
          {" "}minute{minutes === 1 ? "" : "s"} spent for yourself in nature
        </Text>
        <Text style={text.body}>Congrats on completing a thoughtful walk!</Text>
        <TintNote>{`${reflections} reflection${reflections === 1 ? "" : "s"}`}</TintNote>
      </PopupCard>
      <View style={{ gap: space.md }}>
        <Button label="View reflections" variant="white" size="compact" fullWidth onPress={onViewReflections} />
        <Button label="Done" variant="outline" size="compact" fullWidth onPress={onDone} />
      </View>
    </Popup>
  );
}
