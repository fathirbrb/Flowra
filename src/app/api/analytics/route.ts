import { requireActor, fail, ok } from "@/lib/api";
import type { Observation } from "@/lib/types";

export async function GET(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;
  const url = new URL(request.url);
  const days = Math.max(1, Math.min(90, Number(url.searchParams.get("days")) || 30));
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const segment = url.searchParams.get("segment");
  let query = actor.db.from("traffic_observations").select("*,road_segments(name)", { count: "exact" }).gte("observed_at", since).order("observed_at", { ascending: false }).limit(5000);
  if (segment) query = query.eq("road_segment_id", segment);
  const result = await query;
  if (result.error) return fail("Unable to load analytics", 500);
  const rows = (result.data ?? []) as Observation[];
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const grouped = new Map<string, { day: string; volume: number; speeds: number[]; count: number }>();
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, volume: 0, count: 0 }));
  const segments = new Map<string, { id: string; name: string; volume: number; count: number; speedSum: number }>();
  const distribution = { smooth: 0, moderate: 0, heavy: 0 };
  for (const row of rows) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(row.observed_at));
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(new Date(row.observed_at)));
    const entry = grouped.get(day) ?? { day, volume: 0, speeds: [], count: 0 };
    entry.volume += row.vehicle_count; entry.speeds.push(Number(row.average_speed_kmh)); entry.count++; grouped.set(day, entry);
    hourly[hour].volume += row.vehicle_count; hourly[hour].count++;
    const segmentEntry = segments.get(row.road_segment_id) ?? { id: row.road_segment_id, name: row.road_segments?.name ?? "Unknown segment", volume: 0, count: 0, speedSum: 0 };
    segmentEntry.volume += row.vehicle_count; segmentEntry.count++; segmentEntry.speedSum += Number(row.average_speed_kmh); segments.set(row.road_segment_id, segmentEntry);
    distribution[row.status]++;
  }
  const daily = [...grouped.values()].sort((a, b) => a.day.localeCompare(b.day)).map(({ day, volume, speeds, count }) => ({ day, volume, averageSpeed: Math.round(sum(speeds) / count) }));
  const latest = rows[0] ?? null;
  const peak = [...hourly].sort((a, b) => b.volume - a.volume)[0];
  return ok({
    windowDays: days, sampleCount: rows.length, totalInWindow: result.count ?? rows.length,
    averageVolume: rows.length ? Math.round(sum(rows.map(r => r.vehicle_count)) / rows.length) : 0,
    averageSpeed: rows.length ? Math.round(sum(rows.map(r => Number(r.average_speed_kmh))) / rows.length) : 0,
    latest, distribution, daily, hourly,
    segments: [...segments.values()].map(s => ({ ...s, averageSpeed: Math.round(s.speedSum / s.count) })),
    peakHour: peak?.count ? peak.hour : null,
    alerts: rows.filter(r => r.status === "heavy").slice(0, 5),
    syntheticCount: rows.filter(r => r.source === "simulation").length,
  });
}
