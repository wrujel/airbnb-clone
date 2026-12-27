"use client";

import dynamic from "next/dynamic";

import MapPlaceholder from "./MapPlaceholder";

/** Leaflet needs a browser and is sizeable, so it only loads where it is shown. */
const LazyMap = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => (
    <div className="relative h-[35vh] overflow-hidden rounded-lg">
      <MapPlaceholder />
    </div>
  ),
});

export default LazyMap;
