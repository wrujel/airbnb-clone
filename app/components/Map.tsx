"use client";

import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";

import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import prefersReducedMotion from "../libs/prefersReducedMotion";
import MapPlaceholder from "./MapPlaceholder";

// Turbopack only builds StaticImageData for project-local images; assets pulled
// out of node_modules arrive as a bare URL string. Next's types declare both as
// StaticImageData, so reading `.src` here typechecks but is undefined at runtime.
const assetUrl = (asset: string | { src: string }) =>
  typeof asset === "string" ? asset : asset.src;

// @ts-expect-error -- Leaflet keeps `_getIconUrl` off its public types
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: assetUrl(markerIcon2x),
  iconUrl: assetUrl(markerIcon),
  shadowUrl: assetUrl(markerShadow),
});

const DEFAULT_CENTER: L.LatLngTuple = [-12.04318, -77.02824];
const FLIGHT_SECONDS = 1.6;

interface MapProps {
  center?: number[];
}

const viewOf = (center?: number[]) => ({
  center: (center as L.LatLngTuple | undefined) ?? DEFAULT_CENTER,
  zoom: center ? 4 : 2,
});

/** `MapContainer` only reads its centre once, so later ones are flown to here. */
const Camera: React.FC<MapProps> = ({ center }) => {
  const map = useMap();
  const shownCenter = useRef(center);

  useEffect(() => {
    if (shownCenter.current === center) {
      return;
    }

    shownCenter.current = center;

    const view = viewOf(center);

    if (prefersReducedMotion()) {
      map.setView(view.center, view.zoom, { animate: false });
      return;
    }

    map.flyTo(view.center, view.zoom, { duration: FLIGHT_SECONDS });
  }, [map, center]);

  return null;
};

const Map: React.FC<MapProps> = ({ center }) => {
  const [hasTiles, setHasTiles] = useState(false);

  return (
    // `isolate` keeps Leaflet's own layers, which go up to z-index 1000, from
    // competing with the navbar and the dialogs.
    <div className="relative isolate h-[35vh] overflow-hidden rounded-lg">
      <MapContainer
        {...viewOf(center)}
        scrollWheelZoom={false}
        className="h-full z-0"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          // Fires once nothing is left to wait for, failed tiles included.
          eventHandlers={{ load: () => setHasTiles(true) }}
        />
        {center && <Marker position={center as L.LatLngExpression} />}
        <Camera center={center} />
      </MapContainer>
      <MapPlaceholder isHidden={hasTiles} />
    </div>
  );
};

export default Map;
