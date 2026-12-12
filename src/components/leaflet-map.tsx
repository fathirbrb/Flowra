"use client";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { Observation, Segment, Status } from "@/lib/types";
import { formatDate } from "@/components/shared";

const colors: Record<Status, string> = { smooth: "#34d399", moderate: "#fbbf24", heavy: "#f87171" };
export default function LeafletMap({ segments, latest, selected, onSelect }: { segments: Segment[]; latest: Record<string, Observation>; selected: string | null; onSelect: (id: string) => void }) {
  const center: [number, number] = segments.length ? [segments.reduce((n, s) => n + s.latitude, 0) / segments.length, segments.reduce((n, s) => n + s.longitude, 0) / segments.length] : [-5.3825, 105.258];
  return <MapContainer center={center} zoom={15} scrollWheelZoom className="h-[460px] w-full rounded-xl"><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{segments.map(segment => { const item = latest[segment.id]; const color = item ? colors[item.status] : "#94a3b8"; return <CircleMarker key={segment.id} center={[segment.latitude, segment.longitude]} radius={selected === segment.id ? 15 : 11} pathOptions={{ color, fillColor: color, fillOpacity: 0.8, weight: 3 }} eventHandlers={{ click: () => onSelect(segment.id) }}><Popup><strong>{segment.name}</strong><br />{segment.geometry_verified ? "Verified point" : "Illustrative point · unverified"}<br />{item ? `${item.status} · ${item.vehicle_count} vehicles · ${formatDate(item.observed_at)} · ${item.source === "simulation" ? "synthetic" : item.source}` : "No observation in selected period"}</Popup></CircleMarker>; })}</MapContainer>;
}
