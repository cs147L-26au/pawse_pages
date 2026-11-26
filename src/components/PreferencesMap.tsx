// src/components/PreferencesMap.tsx — the Preferences screen's live map: the
// walk the current choices would produce. Pan and pinch-zoom only (no rotate
// or pitch), dimmed by an ink scrim that sits under the route and markers.
//   • paw: where you are (the walk start; not movable)
//   • route: the loop, or start → end along walking paths
//   • end pin (loop off only): drag it; while dragging the allowed end points
//     show as dots, and on release the parent snaps it to the nearest one.
// Nothing here asks the router: a drag changes no input until the pin is
// dropped (onDropEnd). Shows the blurred placeholder until the position is known.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import { colors, overlay, size, space } from "../constants/theme";
import type { LatLng } from "../config/routes";
import { toLngLat } from "../lib/geo";
import { spring, springAt, useReducedMotion } from "../lib/motion";
import { useText } from "../lib/textSize";
import IconButton from "./ui/IconButton";
import { EndPin, PawMarker } from "./ui/MapMarkers";

type Props = {
  start: LatLng | null; // the paw; null until (or unless) location is known
  locationDenied: boolean;
  path: LatLng[] | null; // the route to draw
  end: LatLng | null; // the end pin; null when the loop is on
  candidates: LatLng[] | null; // allowed end points; null when the loop is on
  onDropEnd: (dropped: LatLng) => void;
  onHintsBottom?: (y: number) => void; // screen y of the instructions' bottom edge
};

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

// Covers the whole Web Mercator world, so the scrim dims every style layer below it.
const WORLD: GeoJSON.Feature<GeoJSON.Polygon> = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]] },
};

const ROUND = { "line-cap": "round", "line-join": "round" } as const;

function line(points: LatLng[]): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: points.map(toLngLat) } };
}

function dots(points: LatLng[]): GeoJSON.Feature<GeoJSON.MultiPoint> {
  return { type: "Feature", properties: {}, geometry: { type: "MultiPoint", coordinates: points.map(toLngLat) } };
}

/** [west, south, east, north] around `points`. */
function boundsOf(points: LatLng[]): [number, number, number, number] {
  const lngs = points.map((p) => p.longitude);
  const lats = points.map((p) => p.latitude);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

export default function PreferencesMap({ start, locationDenied, path, end, candidates, onDropEnd, onHintsBottom }: Props) {
  const text = useText();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const cameraRef = useRef<CameraRef>(null);
  const [dragging, setDragging] = useState(false);
  const [drops, setDrops] = useState(0); // remounts the pin after each drop, so it lands on the snapped point
  const draggingRef = useRef(false);
  const pendingFit = useRef(false);
  const [hintsHeight, setHintsHeight] = useState(0); // measured, so the fitted route clears the instructions
  const hintsTop = insets.top + space.lg;
  useEffect(() => {
    onHintsBottom?.(hintsTop + hintsHeight);
  }, [onHintsBottom, hintsTop, hintsHeight]);

  // Instructions + dimming: any map touch hides them, "?" brings them back.
  // `shown` (1 = visible) is a native-driven spring; an interrupted fade hands
  // its current velocity to the next one via springAt().
  const reduced = useReducedMotion();
  const [hintsShown, setHintsShown] = useState(true);
  const hintsShownRef = useRef(true);
  const shown = useRef(new Animated.Value(1)).current;
  const hiddenOpacity = useMemo(() => Animated.subtract(1, shown), [shown]);
  const flight = useRef({ from: 1, to: 1, v0: 0, startedAt: 0 });
  const setHints = useCallback(
    (next: boolean) => {
      hintsShownRef.current = next;
      setHintsShown(next);
      const to = next ? 1 : 0;
      if (reduced) {
        shown.stopAnimation();
        shown.setValue(to);
        flight.current = { from: to, to, v0: 0, startedAt: 0 };
        return;
      }
      // Unit-scale rest thresholds: this value runs 0-1, not pixels.
      const cfg = { ...spring(), restDisplacementThreshold: 0.001, restSpeedThreshold: 0.001 };
      const f = flight.current;
      const now = Date.now();
      const { position: from, velocity } = springAt(cfg, f.from, f.to, f.v0, (now - f.startedAt) / 1000);
      flight.current = { from, to, v0: velocity, startedAt: now };
      Animated.spring(shown, { toValue: to, velocity, ...cfg, useNativeDriver: true }).start();
    },
    [reduced, shown],
  );
  const hideHints = useCallback(() => {
    if (hintsShownRef.current) setHints(false);
  }, [setHints]);
  const showHints = useCallback(() => setHints(true), [setHints]);

  // Fit the allowed points (loop off) or the loop route (loop on). Runs only
  // when that value (or the instructions' height) changes; a change that
  // lands mid-drag waits for the drop. The top padding clears the
  // instructions plus a pin's height, since the north-most point is the top.
  const fitTarget = candidates ?? (end === null ? path : null);
  const fit = () => {
    if (!start || !fitTarget || fitTarget.length === 0) return;
    const bottom = 0.35 * height;
    const wantedTop = hintsTop + hintsHeight + size.endPinH + space.lg;
    const top = Math.min(wantedTop, Math.max(0, height - bottom - size.minFitHeight)); // keep room at large text sizes
    cameraRef.current?.fitBounds(boundsOf([start, ...fitTarget]), {
      padding: { top, bottom, left: 40, right: 40 },
      duration: 600,
    });
  };
  useEffect(() => {
    if (draggingRef.current) pendingFit.current = true;
    else fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitTarget, start, hintsHeight]);

  const showRoute = start && path && path.length > 1;
  const showDots = dragging && candidates && candidates.length > 0;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Image source={require("../../assets/map-blurred.png")} style={StyleSheet.absoluteFill} resizeMode="cover"
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      {start && (
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={mapStyle as StyleSpecification}
          touchRotate={false}
          touchPitch={false}
          attribution={false}
          logo={false}
          compass={false}
          accessibilityLabel="Map of your walk"
          onPress={hideHints}
          onLongPress={hideHints}
          onRegionWillChange={(e) => {
            if (e.nativeEvent.userInteraction) hideHints();
          }}
        >
          <Camera ref={cameraRef} initialViewState={{ center: toLngLat(start), zoom: 15.4 }} />

          {/* Always mounted, in this order, so the layers stack scrim < route < dots. */}
          <GeoJSONSource id="pref-scrim" data={WORLD}>
            <Layer id="pref-scrim-fill" type="fill" paint={{
              "fill-color": overlay.mapScrim,
              "fill-opacity": hintsShown ? 1 : 0,
              // Fixed 250 ms: the one exception to the spring rule, since MapLibre paint can't spring.
              "fill-opacity-transition": { duration: reduced ? 0 : 250, delay: 0 },
            }} />
          </GeoJSONSource>
          <GeoJSONSource id="pref-route" data={showRoute ? line(path) : EMPTY}>
            <Layer id="pref-route-line" type="line" layout={ROUND}
              paint={{ "line-color": colors.ink, "line-width": size.routeLine }} />
          </GeoJSONSource>
          <GeoJSONSource id="pref-snap" data={showDots ? dots(candidates) : EMPTY}>
            <Layer id="pref-snap-dots" type="circle"
              paint={{ "circle-color": overlay.snapDot, "circle-radius": size.snapDot / 2 }} />
          </GeoJSONSource>

          <ViewAnnotation id="pref-start" lngLat={toLngLat(start)} anchor="center">
            <PawMarker />
          </ViewAnnotation>

          {end && (
            <ViewAnnotation
              key={"end-" + drops}
              id={"pref-end-" + drops}
              lngLat={toLngLat(end)}
              anchor="bottom"
              draggable
              onDragStart={() => {
                hideHints();
                draggingRef.current = true;
                setDragging(true);
              }}
              onDragEnd={(e) => {
                draggingRef.current = false;
                setDragging(false);
                setDrops((n) => n + 1);
                const [longitude, latitude] = e.nativeEvent.lngLat;
                onDropEnd({ latitude, longitude });
                if (pendingFit.current) {
                  pendingFit.current = false;
                  fit();
                }
              }}
            >
              <View accessibilityLabel="Walk end point. Drag to change.">
                <EndPin />
              </View>
            </ViewAnnotation>
          )}
        </Map>
      )}

      <Animated.View
        style={[styles.hints, { top: hintsTop, opacity: shown }]}
        pointerEvents="none"
        accessibilityElementsHidden={!hintsShown}
        importantForAccessibility={hintsShown ? "auto" : "no-hide-descendants"}
        onLayout={(e) => setHintsHeight(Math.ceil(e.nativeEvent.layout.height))}
      >
        {locationDenied ? (
          <Text style={text.mapHint}>TURN ON LOCATION TO CHOOSE AN END POINT</Text>
        ) : (
          <>
            <Text style={text.mapHint}>PINCH/ZOOM TO MOVE AROUND</Text>
            <Text style={text.mapHint}>{'TOGGLE OFF "LOOP ROUTE?" TO'}</Text>
            <Text style={text.mapHint}>
              DRAG AND MOVE <EndPin size={Math.min(size.hintPin, text.mapHint.lineHeight)} /> TO CHANGE END LOCATION
            </Text>
          </>
        )}
      </Animated.View>

      {start && (
        <Animated.View
          style={[styles.help, { top: insets.top + space.sm, right: space.lg, opacity: hiddenOpacity }]}
          pointerEvents={hintsShown ? "none" : "box-none"}
          accessibilityElementsHidden={hintsShown}
          importantForAccessibility={hintsShown ? "no-hide-descendants" : "auto"}
        >
          <IconButton kind="help" accessibilityLabel="Show map instructions" onPress={showHints} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hints: { position: "absolute", left: space.xl, right: space.xl, gap: space.xs },
  help: { position: "absolute" },
});
