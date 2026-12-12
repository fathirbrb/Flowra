import type { Observation, Segment, Settings, Status } from "@/lib/types";

// Approximate mall centre from OpenStreetMap way 516996744. This is a viewport centre,
// never a claimed road-segment position or traffic observation.
export const MBK_CENTER: [number, number] = [-5.38196, 105.25953];
export const MAP_RECORD_LIMIT = 1000;

export interface MapPayload {
  segments: Segment[];
  observations: Observation[];
  settings: Settings | null;
  total: number;
  limit: number;
  canConfigure: boolean;
}

export const STATUS_COLORS: Record<Status | "none", string> = {
  smooth: "#34d399",
  moderate: "#fbbf24",
  heavy: "#f87171",
  none: "#94a3b8",
};

export function toJakartaInput(date: Date): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function parseMapWindow(from: string, to: string): { fromIso: string; toIso: string } | null {
  const valid = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!valid.test(from) || !valid.test(to) || from > to) return null;
  const fromMs = Date.parse(`${from}:00+07:00`);
  const toStartMs = Date.parse(`${to}:00+07:00`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toStartMs) || toStartMs - fromMs > 90 * 86400000) return null;
  // Date.parse normalizes invalid dates such as February 30; reject those too.
  if (toJakartaInput(new Date(fromMs)) !== from || toJakartaInput(new Date(toStartMs)) !== to) return null;
  return { fromIso: new Date(fromMs).toISOString(), toIso: new Date(toStartMs + 59999).toISOString() };
}

export function hasVerifiedPoint(segment: Segment): boolean {
  return segment.geometry_verified && Number.isFinite(segment.latitude) && Number.isFinite(segment.longitude)
    && segment.latitude >= -90 && segment.latitude <= 90 && segment.longitude >= -180 && segment.longitude <= 180;
}

export function latestBySegment(observations: Observation[]): Record<string, Observation> {
  const latest: Record<string, Observation> = {};
  for (const item of observations) {
    if (!latest[item.road_segment_id] || item.observed_at > latest[item.road_segment_id].observed_at) latest[item.road_segment_id] = item;
  }
  return latest;
}

export function sourceLabel(source: Observation["source"]): string {
  return source === "simulation" ? "Synthetic simulation" : source === "imported_dataset" ? "Imported dataset" : "Manual observation";
}
