// src/config/walkTypes.ts — the four walk types in the Preferences carousel,
// in carousel order. Edit titles, descriptions and icons here.
// Keep descriptions short (about 35 characters) so they fit on two lines.

import type { Feather, Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

export type WalkType = "Reflective" | "Gentle" | "Steady" | "Brisk";

export type WalkTypeIcon =
  | { family: "Ionicons"; name: ComponentProps<typeof Ionicons>["name"] }
  | { family: "Feather"; name: ComponentProps<typeof Feather>["name"] };

export type WalkTypeInfo = {
  id: WalkType;
  title: string;
  description: string;
  icon: WalkTypeIcon;
};

export const WALK_TYPES: readonly WalkTypeInfo[] = [
  {
    id: "Reflective",
    title: "REFLECTIVE",
    description: "A calm walk to unpack past events",
    icon: { family: "Ionicons", name: "bulb-outline" },
  },
  {
    id: "Gentle",
    title: "GENTLE",
    description: "An easy walk with room to pause", // TODO(design): placeholder copy
    icon: { family: "Feather", name: "feather" },
  },
  {
    id: "Steady",
    title: "STEADY",
    description: "A balanced pace to clear your head", // TODO(design): placeholder copy
    icon: { family: "Feather", name: "compass" },
  },
  {
    id: "Brisk",
    title: "BRISK",
    description: "A quicker walk to lift your energy", // TODO(design): placeholder copy
    icon: { family: "Feather", name: "wind" },
  },
];

export function isWalkType(value: unknown): value is WalkType {
  return WALK_TYPES.some((t) => t.id === value);
}
