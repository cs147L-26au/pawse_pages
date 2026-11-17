import { Stack } from "expo-router";

import { fonts } from "../constants/theme";
import { useAppFonts } from "../lib/useAppFonts";

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null; // wait for fonts so text doesn't "jump"

  // Adding a screen: create src/app/<name>.tsx, add a <Stack.Screen name="<name>">
  // line below (headerShown: false for full-screen designs), and link it from
  // the dev menu (app/index.tsx) if you need a shortcut while building.
  return (
    <Stack screenOptions={{ headerTitleStyle: { fontFamily: fonts.sansBold } }}>
      <Stack.Screen name="index" options={{ title: "Dev Menu" }} />
      <Stack.Screen name="landing" options={{ title: "Landing", headerShown: false }} />
      <Stack.Screen name="walk" options={{ title: "Walk", headerShown: false }} />
      <Stack.Screen name="settings" options={{ title: "Settings", headerShown: false }} />
      <Stack.Screen name="blank" options={{ title: "Blank" }} />
      <Stack.Screen name="reflect" options={{ title: "Reflect" }} />
    </Stack>
  );
}
