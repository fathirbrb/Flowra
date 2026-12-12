import { requireActor, csv } from "@/lib/api";

export async function GET(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;
  const url = new URL(request.url);
  let query = actor.db.from("traffic_observations").select("id,observed_at,road_segments(name),vehicle_count,average_speed_kmh,duration_minutes,source,status,remarks").order("observed_at", { ascending: false }).limit(5000);
  const segment = url.searchParams.get("segment");
  const source = url.searchParams.get("source");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (segment) query = query.eq("road_segment_id", segment);
  if (source && ["manual_observation", "imported_dataset", "simulation"].includes(source)) query = query.eq("source", source);
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte("observed_at", `${from}T00:00:00+07:00`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lte("observed_at", `${to}T23:59:59+07:00`);
  const { data, error: dbError } = await query;
  if (dbError) return new Response("Unable to export", { status: 500 });
  return csv([["id", "observed_at", "segment", "vehicle_count", "average_speed_kmh", "duration_minutes", "source", "status", "remarks"], ...(data ?? []).map(row => [row.id, row.observed_at, (row.road_segments as unknown as { name: string } | null)?.name, row.vehicle_count, row.average_speed_kmh, row.duration_minutes, row.source, row.status, row.remarks])], "flowra-observations.csv");
}
