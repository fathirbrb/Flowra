"use client";

import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Popup, ScaleControl, TileLayer, useMap } from "react-leaflet";
import { formatDate } from "@/components/shared";
import { hasVerifiedPoint, MBK_CENTER, sourceLabel, STATUS_COLORS } from "@/lib/map-data";
import type { Observation, Segment } from "@/lib/types";

function MapViewport({ points, selected }: { points: Segment[]; selected: Segment | null }) {
  const map = useMap();
  const pointKey = points.map(point => `${point.id}:${point.latitude}:${point.longitude}`).join("|");

  useEffect(() => {
    if (!points.length) { map.setView(MBK_CENTER, 16); return; }
    if (points.length === 1) { map.setView([points[0].latitude, points[0].longitude], 16); return; }
    map.fitBounds(points.map(point => [point.latitude, point.longitude] as [number, number]), { padding: [36, 36], maxZoom: 16 });
    // Coordinates, rather than filtering or observation changes, control the initial viewport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointKey]);

  useEffect(() => {
    if (selected && hasVerifiedPoint(selected)) map.flyTo([selected.latitude, selected.longitude], Math.max(map.getZoom(), 16), { duration: 0.5 });
  }, [map, selected]);
  return null;
}

export default function LeafletMap({ segments, latest, selectedId, onSelect, compact = false }: {
  segments: Segment[];
  latest: Record<string, Observation>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const [tileError, setTileError] = useState(false);
  const points = segments.filter(hasVerifiedPoint);
  const selected = points.find(point => point.id === selectedId) ?? null;

  return <div role="region" aria-label="Interactive traffic map of the Mall Boemi Kedaton area" className="relative overflow-hidden rounded-xl border border-[#34515b]">
    <MapContainer center={MBK_CENTER} zoom={16} minZoom={11} maxZoom={19} scrollWheelZoom className={`w-full ${compact ? "h-[440px] md:h-[510px]" : "h-[500px] md:h-[620px]"}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        eventHandlers={{ tileerror: () => setTileError(true), tileload: () => setTileError(false) }}
      />
      <ScaleControl position="bottomleft" imperial={false} />
      <MapViewport points={points} selected={selected} />
      {points.map(segment => {
        const observation = latest[segment.id];
        const color = STATUS_COLORS[observation?.status ?? "none"];
        return <CircleMarker
          key={segment.id}
          center={[segment.latitude, segment.longitude]}
          radius={selectedId === segment.id ? 14 : 10}
          pathOptions={{ color: "#07131b", fillColor: color, fillOpacity: 0.95, weight: 2 }}
          eventHandlers={{ click: () => onSelect(segment.id) }}
        ><Popup><div className="min-w-44"><strong>{segment.name}</strong><div className="mt-1 text-xs">Verified point location</div>{observation ? <div className="mt-2 text-xs">{observation.status} · {observation.vehicle_count.toLocaleString("id-ID")} vehicles<br />{Number(observation.average_speed_kmh)} km/h · {formatDate(observation.observed_at)}<br />{sourceLabel(observation.source)}</div> : <div className="mt-2 text-xs">No observation in this period</div>}</div></Popup></CircleMarker>;
      })}
    </MapContainer>
    {tileError && <div role="status" className="absolute left-3 top-3 z-[500] max-w-60 rounded-lg bg-[#102630]/95 p-3 text-xs text-white">Map tiles could not load. Check your network connection; traffic records are still available in the side panel.</div>}
  </div>;
}
