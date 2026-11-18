// src/components/CoverMap.tsx — the front cover's background: a live map of
// wherever you are, with every label removed (no street or building names),
// so it reads as artwork. Not interactive. Shows the static blurred map until
// your location is known.

import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import type { StyleSpecification } from "@maplibre/maplibre-react-native";

import mapStyle from "../constants/map-style.json";
import type { LatLng } from "../config/routes";
import { toLngLat } from "../lib/geo";

// MapLibre is native code: it only exists in a development build. Load it
// lazily so the cover still works (with the static image) in Expo Go or an
// older build instead of crashing the whole app.
let MapLibre: typeof import("@maplibre/maplibre-react-native") | null = null;
try {
  MapLibre = require("@maplibre/maplibre-react-native");
} catch {
  MapLibre = null;
}

// Same style as the walk map, minus every text/icon (symbol) layer.
const NO_LABELS: StyleSpecification = {
  ...(mapStyle as StyleSpecification),
  layers: (mapStyle as StyleSpecification).layers.filter((l) => l.type !== "symbol"),
};

export default function CoverMap() {
  const [here, setHere] = useState<LatLng | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted" || cancelled) return;
      const pos =
        (await Location.getLastKnownPositionAsync().catch(() => null)) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null));
      if (pos && !cancelled) setHere({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={require("../../assets/map-blurred.png")} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {here && MapLibre && (
        <MapLibre.Map
          style={StyleSheet.absoluteFill}
          mapStyle={NO_LABELS}
          dragPan={false}
          touchZoom={false}
          doubleTapZoom={false}
          doubleTapHoldZoom={false}
          touchRotate={false}
          touchPitch={false}
          attribution={false}
          logo={false}
          compass={false}
        >
          <MapLibre.Camera initialViewState={{ center: toLngLat(here), zoom: 15.4 }} />
        </MapLibre.Map>
      )}
    </View>
  );
}
