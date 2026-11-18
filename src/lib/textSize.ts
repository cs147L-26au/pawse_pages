// src/lib/textSize.ts — the Settings "Text size" choice, applied app-wide.
//
// Components use useText() instead of importing `text` directly:
//   const text = useText();   <Text style={text.body}>…</Text>
// It returns the theme's text styles with fontSize / lineHeight scaled, and
// re-renders the component when the setting changes.
// (System-wide font scaling from iOS/Android settings still applies on top.)

import { useMemo, useSyncExternalStore } from "react";
import type { TextStyle } from "react-native";

import { text as baseText } from "../constants/theme";

export type TextSize = "small" | "medium" | "large";
export const TEXT_SCALE: Record<TextSize, number> = { small: 0.88, medium: 1, large: 1.2 };

let current: TextSize = "medium"; // TODO(sprint 2): save with the user's settings
const listeners = new Set<() => void>();

export function setTextSize(size: TextSize) {
  if (size === current) return;
  current = size;
  listeners.forEach((l) => l());
}

export function useTextSize(): TextSize {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

type TextStyles = typeof baseText;

function scaled(scale: number): TextStyles {
  if (scale === 1) return baseText;
  const out = {} as Record<string, TextStyle>;
  for (const [key, style] of Object.entries(baseText) as [string, TextStyle][]) {
    out[key] = {
      ...style,
      ...(style.fontSize ? { fontSize: Math.round(style.fontSize * scale * 10) / 10 } : null),
      ...(style.lineHeight ? { lineHeight: Math.round(style.lineHeight * scale) } : null),
    };
  }
  return out as TextStyles;
}

/** Theme text styles at the user's chosen text size. */
export function useText(): TextStyles {
  const size = useTextSize();
  return useMemo(() => scaled(TEXT_SCALE[size]), [size]);
}
