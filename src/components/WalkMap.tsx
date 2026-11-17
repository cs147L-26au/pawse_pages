// src/components/WalkMap.tsx — Prince's MapLibre map + the walk on top:
//   • planned route: brown line start → A → B → C → D
//   • walked path: green with a brown outline
//   • pins (design system "Map pins"): Start dot, Upcoming (brown A),
//     Done (green A), You are here (green circle)

import { StyleSheet, Text, View } from "react-native";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  ViewAnnotation,
  type StyleSpecification,
} from "@maplibre/maplibre-react-native";

import mapStyle from "../constants/map-style.json";
import { colors, size, text } from "../constants/theme";
import type { LatLng, Route } from "../config/routes";
import { toLngLat } from "../lib/geo";

type Props = {
  route: Route;
  walked: LatLng[];
  reachedCount: number;
  center: LatLng;
  current: LatLng;
};

function line(points: LatLng[]): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: points.map(toLngLat) } };
}

const ROUND = { "line-cap": "round", "line-join": "round" } as const;

export default function WalkMap({ route, walked, reachedCount, center, current }: Props) {
  const planned = [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={mapStyle as StyleSpecification}
      accessibilityLabel={`Walk map. ${reachedCount} of ${route.checkpoints.length} checkpoints reached.`}
    >
      <Camera initialViewState={{ center: toLngLat(center), zoom: 15.5 }} />

      <GeoJSONSource id="route-planned" data={line(planned)}>
        <Layer id="route-planned-line" type="line" layout={ROUND}
          paint={{ "line-color": colors.brown, "line-width": size.routeLine }} />
      </GeoJSONSource>

      {walked.length > 1 && (
        <GeoJSONSource id="route-walked" data={line(walked)}>
          <Layer id="route-walked-edge" type="line" layout={ROUND}
            paint={{ "line-color": colors.brown, "line-width": size.walkedEdge }} />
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
            <View style={[styles.pin, done && styles.pinDone]}
              accessibilityLabel={`Checkpoint ${c.id}, ${done ? "reached" : "upcoming"}`}>
              <Text style={[text.pinLetter, done && { color: colors.ink }]}>{c.id}</Text>
            </View>
          </ViewAnnotation>
        );
      })}

      <ViewAnnotation id="you" lngLat={toLngLat(current)} anchor="center">
        <View style={styles.you} accessibilityLabel="You are here" />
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
  pinDone: { backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.ink },
  start: { width: S, height: S, borderRadius: S / 2, backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.ink },
  you: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.green, borderWidth: 2, borderColor: colors.ink,
    shadowColor: colors.green, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
  },
});
