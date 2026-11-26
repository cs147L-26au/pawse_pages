// src/components/CoverMap.tsx — the front cover's background: a live map of
// wherever you are, with every label removed (no street or building names),
// so it reads as artwork. Not interactive. Shows the static blurred map until
// your location is known.

import { Image, StyleSheet, View } from "react-native";
import { Camera, Map, type StyleSpecification } from "@maplibre/maplibre-react-native";

import mapStyle from "../constants/map-style.json";
import { useCurrentPosition } from "../hooks/useCurrentPosition";
import { toLngLat } from "../lib/geo";

// Same style as the walk map, minus every text/icon (symbol) layer.
const NO_LABELS: StyleSpecification = {
  ...(mapStyle as StyleSpecification),
  layers: (mapStyle as StyleSpecification).layers.filter((l) => l.type !== "symbol"),
};

export default function CoverMap() {
  const { position: here } = useCurrentPosition();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={require("../../assets/map-blurred.png")} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {here && (
        <Map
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
          <Camera initialViewState={{ center: toLngLat(here), zoom: 15.4 }} />
        </Map>
      )}
    </View>
  );
}
