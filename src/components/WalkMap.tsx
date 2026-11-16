// src/components/WalkMap.tsx
// Prince's MapLibre map + the walk on top of it:
//   • route still ahead: thin brown line (like the progress-bar track)
//   • walked path: green with a brown edge (like the filled progress bar)
//   • checkpoints A–D: brown pins, green once reached
//   • you: MapLibre's UserLocation puck
//
// Uses @maplibre/maplibre-react-native v11 (needs a dev build, not Expo Go).

import { StyleSheet, Text, View } from "react-native";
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
import type { Route, LatLng } from "../config/routes";
import { toLngLat } from "../lib/geo";

const BROWN = "#423531";
const GREEN = "#DEECB6";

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

export default function WalkMap({ route, walked, reachedCount, center }: Props) {
  // Planned route: start → A → B → C → D (straight lines for Sprint 1;
  // Sprint 2: replace with a real walking route from a directions API).
  const planned = [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={mapStyle as StyleSpecification}
      accessibilityLabel={`Walk map. ${reachedCount} of ${route.checkpoints.length} checkpoints reached.`}
    >
      <Camera initialViewState={{ center: toLngLat(center), zoom: 15.5 }} />

      {/* Route still ahead */}
      <GeoJSONSource id="route-planned" data={line(planned)}>
        <Layer
          id="route-planned-line"
          type="line"
          layout={{ "line-cap": "round", "line-join": "round" }}
          paint={{ "line-color": BROWN, "line-width": 4 }}
        />
      </GeoJSONSource>

      {/* Walked path: brown edge underneath, green on top */}
      {walked.length > 1 && (
        <GeoJSONSource id="route-walked" data={line(walked)}>
          <Layer
            id="route-walked-edge"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": BROWN, "line-width": 9 }}
          />
          <Layer
            id="route-walked-fill"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": GREEN, "line-width": 5 }}
          />
        </GeoJSONSource>
      )}

      {/* Start point */}
      <ViewAnnotation id="start" lngLat={toLngLat(route.start.coordinate)} anchor="center">
        <View style={styles.start} accessibilityLabel={`Start: ${route.start.label}`} />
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
              <Text style={[styles.pinText, done && styles.pinTextDone]}>{c.id}</Text>
            </View>
          </ViewAnnotation>
        );
      })}

      {/* You are here */}
      <UserLocation />
    </Map>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: BROWN,
    alignItems: "center", justifyContent: "center",
  },
  pinDone: { backgroundColor: GREEN, borderWidth: 2, borderColor: BROWN },
  pinText: { color: "#fff", fontSize: 17, fontFamily: "DMSerifDisplay" },
  pinTextDone: { color: BROWN },
  start: {
    width: 16, height: 16, borderRadius: 8, backgroundColor: GREEN,
    borderWidth: 2.5, borderColor: BROWN,
  },
});
