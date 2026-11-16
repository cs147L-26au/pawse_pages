import { Slot } from "expo-router";

import { useAppFonts } from "../lib/useAppFonts";

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null; // wait for fonts so text doesn't "jump"
  return <Slot />;
}
