"use client";

import "leaflet/dist/leaflet.css";

import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

import { buildGibsTileUrl } from "@/lib/nightbreath/api";
import type { NasaGibsLayer, NeighborhoodInsight } from "@/lib/nightbreath/types";

type NightMapProps = {
  neighborhoods: NeighborhoodInsight[];
  layers: NasaGibsLayer[];
  defaultDate: string;
};

function scoreColor(score: number): string {
  if (score >= 80) {
    return "#ff5d3f";
  }
  if (score >= 65) {
    return "#ffa23a";
  }
  if (score >= 50) {
    return "#ffd661";
  }
  if (score >= 35) {
    return "#6ecbe8";
  }
  return "#5d92e8";
}

export default function NightMap({ neighborhoods, layers, defaultDate }: NightMapProps) {
  const [layerId, setLayerId] = useState(layers[0]?.id ?? "");
  const [date, setDate] = useState(defaultDate);
  const [overlayOpacity, setOverlayOpacity] = useState(62);

  const selectedLayer = useMemo(
    () => layers.find((layer) => layer.id === layerId) ?? layers[0],
    [layerId, layers],
  );

  const overlayUrl = selectedLayer
    ? buildGibsTileUrl(selectedLayer.layerId, date)
    : "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Night/default/2024-07-15/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#05070d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
      <div className="border-b border-white/10 p-4 lg:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-xs text-white/70">
            NASA Overlay Layer
            <select
              value={layerId}
              onChange={(event) => setLayerId(event.target.value)}
              className="rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none transition focus:border-[#ff8f4d]"
            >
              {layers.map((layer) => (
                <option key={layer.id} value={layer.id} className="bg-[#101420] text-white">
                  {layer.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-white/70">
            Snapshot Date
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none transition focus:border-[#ff8f4d]"
            />
          </label>

          <label className="flex min-w-[160px] flex-col gap-1 text-xs text-white/70">
            Overlay Opacity ({overlayOpacity}%)
            <input
              type="range"
              min={15}
              max={95}
              value={overlayOpacity}
              onChange={(event) => setOverlayOpacity(Number(event.target.value))}
              className="accent-[#ff8f4d]"
            />
          </label>
        </div>

        <p className="mt-2 text-xs text-white/55">{selectedLayer?.description}</p>
      </div>

      <MapContainer
        center={[43.68, -79.39]}
        zoom={10.25}
        scrollWheelZoom
        className="h-[560px] w-full"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; OpenStreetMap contributors &copy; CARTO'
        />

        <TileLayer
          url={overlayUrl}
          opacity={overlayOpacity / 100}
          attribution='NASA GIBS <a href="https://earthdata.nasa.gov/gibs" target="_blank">WMTS</a>'
        />

        {neighborhoods.map((neighborhood) => (
          <CircleMarker
            key={neighborhood.id}
            center={[neighborhood.latitude, neighborhood.longitude]}
            radius={Math.max(6, neighborhood.vulnerabilityScore / 8)}
            pathOptions={{
              color: scoreColor(neighborhood.vulnerabilityScore),
              fillColor: scoreColor(neighborhood.vulnerabilityScore),
              fillOpacity: 0.55,
              weight: 1,
            }}
          >
            <Popup>
              <div className="space-y-1 text-sm">
                <p className="font-semibold">{neighborhood.name}</p>
                <p>Vulnerability Score: {neighborhood.vulnerabilityScore}</p>
                <p>Modeled Night Exposure: {neighborhood.modeledExposureNightC.toFixed(1)}C</p>
                <p>Warming Since 2000: +{neighborhood.warmingSince2000C.toFixed(1)}C</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
