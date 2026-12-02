// src/components/WalkMap.tsx — Prince's MapLibre map + the walk on top:
//   • planned route: dark line along real walking paths (lib/walkingRoute.ts)
//   • walked path: pale (lime) center with a dark outline
//   • markers (design system "Checkpoint markers and route"):
//       you are here = paw marker · done = lime A · upcoming = dark B
//       start = small lime dot
//   • double tap anywhere: back to you, at the starting zoom, north up

import { useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  ViewAnnotation,
  type CameraRef,
  type StyleSpecification,
} from "@maplibre/maplibre-react-native";

import mapStyle from "../constants/map-style.json";
import { colors, size, text } from "../constants/theme";
import type { LatLng, Route } from "../config/routes";
import { toLngLat } from "../lib/geo";
import * as haptics from "../lib/haptics";
import { PawMarker } from "./ui/MapMarkers";
import { PulseRing, Stamp } from "./ui/Motion";

type Props = {
  route: Route;
  path?: LatLng[]; // walking directions; straight lines between pins if missing
  walked: LatLng[];
  reachedCount: number;
  center: LatLng;
  current: LatLng;
};

function line(points: LatLng[]): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: points.map(toLngLat) } };
}

const ROUND = { "line-cap": "round", "line-join": "round" } as const;
const ZOOM = 15.6; // starting zoom, and where double tap returns to
const DOUBLE_TAP_MS = 300;

export default function WalkMap({ route, path, walked, reachedCount, center, current }: Props) {
  const planned = path && path.length > 1 ? path : [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];

  // Double tap = recenter on you (instead of MapLibre's double-tap zoom).
  const cameraRef = useRef<CameraRef>(null);
  const lastTap = useRef(0);
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      haptics.tick();
      cameraRef.current?.easeTo({ center: toLngLat(current), zoom: ZOOM, bearing: 0, pitch: 0, duration: 450 });
    } else {
      lastTap.current = now;
    }
  };

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={mapStyle as StyleSpecification}
      accessibilityLabel={`Walk map. ${reachedCount} of ${route.checkpoints.length} checkpoints reached.`}
      accessibilityHint="Double tap to center the map on you"
      doubleTapZoom={false}
      onPress={onTap}
    >
      <Camera ref={cameraRef} initialViewState={{ center: toLngLat(center), zoom: ZOOM }} />

      <GeoJSONSource id="route-planned" data={line(planned)}>
        <Layer id="route-planned-line" type="line" layout={ROUND}
          paint={{ "line-color": colors.ink, "line-width": size.routeLine }} />
      </GeoJSONSource>

      {walked.length > 1 && (
        <GeoJSONSource id="route-walked" data={line(walked)}>
          <Layer id="route-walked-edge" type="line" layout={ROUND}
            paint={{ "line-color": colors.ink, "line-width": size.walkedEdge }} />
          <Layer id="route-walked-fill" type="line" layout={ROUND}
            paint={{ "line-color": colors.green, "line-width": size.walkedFill }} />
        </GeoJSONSource>
      )}

      <ViewAnnotation id="start" lngLat={toLngLat(route.start.coordinate)} anchor="center">
        <View style={styles.start} accessibilityLabel={`Start: ${route.start.label}`} />
      </ViewAnnotation>

      {route.checkpoints.map((c, i) => {
        const done = i < reachedCount;
        return (
          <ViewAnnotation key={c.id} id={`cp-${c.id}`} lngLat={toLngLat(c.coordinate)} anchor="center">
            <Stamp play={done}>
              <View style={[styles.pin, done && styles.pinDone]}
                accessibilityLabel={`Checkpoint ${c.id}, ${done ? "reached" : "upcoming"}`}>
                <Text style={[text.pinLetter, done && { color: colors.ink }]}>{c.id}</Text>
              </View>
            </Stamp>
          </ViewAnnotation>
        );
      })}

      <ViewAnnotation id="you" lngLat={toLngLat(current)} anchor="center">
        {/* Room for the pulse ring to grow without being clipped */}
        <View style={styles.you}>
          <PulseRing size={size.pawPin} color={colors.green} />
          <PawMarker />
        </View>
      </ViewAnnotation>
    </Map>
  );
}

const P = size.mapPin;
const S = size.startPin;

const styles = StyleSheet.create({
  pin: {
    width: P, height: P, borderRadius: P / 2, backgroundColor: colors.brown,
    alignItems: "center", justifyContent: "center",
  },
  pinDone: { backgroundColor: colors.green, borderWidth: 2, borderColor: colors.ink },
  you: { width: size.pawPin * 2.4, height: size.pawPin * 2.4, alignItems: "center", justifyContent: "center" },
  start: { width: S, height: S, borderRadius: S / 2, backgroundColor: colors.green, borderWidth: 2, borderColor: colors.ink },
});
