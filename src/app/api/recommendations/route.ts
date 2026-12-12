import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { recommend } from "@/lib/traffic/rules";
import { z } from "zod";

export async function GET() {
  const { actor, error } = await requireActor();
  if (error) return error;
  const result = await actor.db.from("traffic_recommendations").select("*,traffic_observations(observed_at,vehicle_count,average_speed_kmh,status,source,road_segments(name))").order("created_at", { ascending: false }).limit(100);
  if (result.error) return fail("Unable to load recommendations", 500);
  const pending = await actor.db.from("traffic_recommendations").select("id", { count: "exact", head: true }).eq("review_status", "pending");
  return pending.error ? fail("Unable to load recommendation count", 500) : ok({ items: result.data, totalPending: pending.count ?? 0 });
}

export async function POST(request: Request) {
  const { actor, error } = await requireActor("review");
  if (error) return error;
  const parsed = z.object({ observation_id: z.uuid() }).safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid observation ID", 400);
  const { data: observation } = await actor.db.from("traffic_observations").select("*").eq("id", parsed.data.observation_id).single();
  if (!observation) return fail("Observation not found", 404);
  const { data: prior } = await actor.db.from("traffic_observations").select("observed_at,vehicle_count").eq("road_segment_id", observation.road_segment_id).neq("id", observation.id).lt("observed_at", observation.observed_at).order("observed_at", { ascending: false }).limit(200);
  const targetHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(new Date(observation.observed_at));
  const sameHour = (prior ?? []).filter(row => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(new Date(row.observed_at)) === targetHour);
  const average = sameHour.length ? sameHour.reduce((sum, row) => sum + row.vehicle_count, 0) / sameHour.length : undefined;
  const draft = recommend(observation, average);
  if (!draft) return fail("No rule-based recommendation applies to this observation", 422);
  const result = await actor.db.from("traffic_recommendations").insert({ observation_id: observation.id, ...draft }).select().single();
  return result.error ? fail("Unable to save recommendation", 500) : ok(result.data, 201);
}
