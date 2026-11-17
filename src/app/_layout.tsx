import { Stack } from "expo-router";

import { useAppFonts } from "../lib/useAppFonts";
import { WalkSessionProvider } from "../state/walkSession";

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null; // wait for fonts so text doesn't "jump"
  return (
    // TODO(andy): real navigation (landing → preferences → walk). The walk
    // session wraps everything so the left and right screens share one walk.
    <WalkSessionProvider>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </WalkSessionProvider>
  );
}
