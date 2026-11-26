import { Stack } from "expo-router";

import { useAppFonts } from "../lib/useAppFonts";
import { useSettingsSync } from "../state/settings";
import { WalkSessionProvider } from "../state/walkSession";

export default function RootLayout() {
  const fontsReady = useAppFonts();
  useSettingsSync(); // Settings reach the paired phone (src/state/settings.ts)
  if (!fontsReady) return null; // wait for fonts so text doesn't "jump"
  return (
    // Navigation: dev menu (index) → Left screen: landing → GO → walk
    //                              → Right screen: blank → (paired GO) → reflect
    // TODO: preferences step between landing and walk.
    // The walk session wraps everything so the left and right screens share one
    // walk; src/lib/sync.ts keeps the two phones' sessions in step.
    // Adding a screen: just create src/app/<name>.tsx (no list to update here).
    <WalkSessionProvider>
      {/* gestureEnabled: false — no swipe-back. Screens change only through
          buttons, so a stray swipe can't pull a phone out of the walk. */}
      <Stack screenOptions={{ headerShown: false, animation: "fade", gestureEnabled: false }} />
    </WalkSessionProvider>
  );
}
