// src/components/WalkMap.tsx
// Prince's MapLibre map + the walk on top of it:
//   • planned route: brown line through start → A → B → C → D
//   • walked path: green with a brown outline (like the progress bar)
//   • start: green paw pin · checkpoints: brown letter pins, green once reached
//   • you: MapLibre's blue location dot
// Colors/sizes come from src/constants/theme.ts.

import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  UserLocation,
  ViewAnnotation,
  type StyleSpecification,
} from "@maplibre/maplibre-react-native";

import mapStyle from "../constants/map-style.json"; // Prince's custom style
import { colors, size, text } from "../constants/theme";
import type { LatLng, Route } from "../config/routes";
import { toLngLat } from "../lib/geo";

type Props = {
  route: Route;
  walked: LatLng[];
  reachedCount: number;
  center: LatLng;
};

function line(points: LatLng[]): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: points.map(toLngLat) },
  };
}

const ROUND = { "line-cap": "round", "line-join": "round" } as const;

export default function WalkMap({ route, walked, reachedCount, center }: Props) {
  // Sprint 1: straight lines between points. Sprint 2: real walking directions.
  const planned = [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={mapStyle as StyleSpecification}
      accessibilityLabel={`Walk map. ${reachedCount} of ${route.checkpoints.length} checkpoints reached.`}
    >
      <Camera initialViewState={{ center: toLngLat(center), zoom: 15.5 }} />

      <GeoJSONSource id="route-planned" data={line(planned)}>
        <Layer
          id="route-planned-line"
          type="line"
          layout={ROUND}
          paint={{ "line-color": colors.brown, "line-width": size.routeLine }}
        />
      </GeoJSONSource>

      {walked.length > 1 && (
        <GeoJSONSource id="route-walked" data={line(walked)}>
          <Layer
            id="route-walked-edge"
            type="line"
            layout={ROUND}
            paint={{ "line-color": colors.brown, "line-width": size.walkedEdge }}
          />
          <Layer
            id="route-walked-fill"
            type="line"
            layout={ROUND}
            paint={{ "line-color": colors.green, "line-width": size.walkedFill }}
          />
        </GeoJSONSource>
      )}

      {/* Start: paw pin */}
      <ViewAnnotation id="start" lngLat={toLngLat(route.start.coordinate)} anchor="center">
        <View style={styles.start} accessibilityLabel={`Start: ${route.start.label}`}>
          <MaterialCommunityIcons name="paw" size={18} color={colors.brown} />
        </View>
      </ViewAnnotation>

      {/* Checkpoints A–D */}
      {route.checkpoints.map((c, i) => {
        const done = i < reachedCount;
        return (
          <ViewAnnotation key={c.id} id={`cp-${c.id}`} lngLat={toLngLat(c.coordinate)} anchor="center">
            <View
              style={[styles.pin, done && styles.pinDone]}
              accessibilityLabel={`Checkpoint ${c.id}, ${c.label}, ${done ? "reached" : "upcoming"}`}
            >
              <Text style={[text.pinLetter, done && { color: colors.brown }]}>{c.id}</Text>
            </View>
          </ViewAnnotation>
        );
      })}

      <UserLocation />
    </Map>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: size.mapPin, height: size.mapPin, borderRadius: size.mapPin / 2,
    backgroundColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  pinDone: { backgroundColor: colors.green, borderWidth: 2.5, borderColor: colors.brown },
  start: {
    width: size.startPin, height: size.startPin, borderRadius: size.startPin / 2,
    backgroundColor: colors.green, borderWidth: 2.5, borderColor: colors.brown,
    alignItems: "center", justifyContent: "center",
  },
});
