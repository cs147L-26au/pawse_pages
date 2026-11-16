// src/lib/useAppFonts.ts — loads our Google fonts once, at app start.
// Font names here must match `fonts` in src/constants/theme.ts.

import { useFonts } from "expo-font";
import { DMSerifDisplay_400Regular } from "@expo-google-fonts/dm-serif-display";
import { Sen_400Regular, Sen_700Bold } from "@expo-google-fonts/sen";

import { fonts } from "../constants/theme";

export function useAppFonts() {
  const [loaded, error] = useFonts({
    [fonts.serif]: DMSerifDisplay_400Regular,
    [fonts.sans]: Sen_400Regular,
    [fonts.sansBold]: Sen_700Bold,
  });
  // If a font fails to load, carry on with system fonts instead of a blank app.
  return loaded || !!error;
}
