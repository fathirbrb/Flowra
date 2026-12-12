import { createClient, configured } from "@/lib/supabase/server";
import { csv, fail, ok } from "@/lib/api";

export async function GET(request: Request) {
  if (!configured()) return fail("Supabase is not configured", 503);
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const to = url.searchParams.get("to") ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to || (new Date(to).getTime() - new Date(from).getTime()) > 366 * 86400000) return fail("Invalid date range", 400);
  const db = await createClient();
  const { data, error } = await db.rpc("public_traffic_daily", { from_date: from, to_date: to });
  if (error) return error.code === "PGRST202"
    ? fail("Flowra database schema is not initialized. Run the SQL migration in Supabase; see README setup.", 503)
    : fail("Unable to load public data", 500);
  const segment = url.searchParams.get("segment");
  const items = segment ? (data ?? []).filter((row: { road_segment_id: string }) => row.road_segment_id === segment) : data ?? [];
  if (url.searchParams.get("format") === "csv") return csv([["day", "segment", "observation_count", "total_vehicles", "average_speed_kmh", "simulated_count", "heavy_count", "moderate_count"], ...items.map((r: { day: string; segment_name: string; observation_count: number; total_vehicles: number; average_speed_kmh: number; simulated_count: number; heavy_count: number; moderate_count: number }) => [r.day, r.segment_name, r.observation_count, r.total_vehicles, r.average_speed_kmh, r.simulated_count, r.heavy_count, r.moderate_count])], "flowra-public-aggregates.csv");
  return ok({ items });
}
