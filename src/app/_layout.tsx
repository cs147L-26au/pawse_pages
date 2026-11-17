import { Stack } from "expo-router";

import { useAppFonts } from "../lib/useAppFonts";
import { WalkSessionProvider } from "../state/walkSession";

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null; // wait for fonts so text doesn't "jump"
  return (
    // Navigation: dev menu (index) → Left screen: landing → GO → walk
    //                              → Right screen: blank → (paired GO) → reflect
    // TODO: preferences step between landing and walk.
    // The walk session wraps everything so the left and right screens share one
    // walk; src/lib/sync.ts keeps the two phones' sessions in step.
    // Adding a screen: just create src/app/<name>.tsx (no list to update here).
    <WalkSessionProvider>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </WalkSessionProvider>
  );
}
