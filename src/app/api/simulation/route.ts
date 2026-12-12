import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { simulationSchema } from "@/lib/validation";
import { simulateObservation } from "@/lib/traffic/simulation";
import { classifyTraffic } from "@/lib/traffic/rules";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";

export async function POST(request: Request) {
  const { actor, error } = await requireActor("manage_observations");
  if (error) return error;
  const parsed = simulationSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid simulation settings", 400);
  const { data: segment } = await actor.db.from("road_segments").select("id").eq("id", parsed.data.road_segment_id).eq("active", true).single();
  if (!segment) return fail("Segment not found", 404);
  const { data: settings } = await actor.db.from("app_settings").select("*").eq("id", 1).single();
  const sample = simulateObservation(new Date(), parsed.data.density);
  const status = classifyTraffic(sample, (settings ?? DEFAULT_SETTINGS) as Settings);
  const result = await actor.db.from("traffic_observations").insert({ ...sample, road_segment_id: segment.id, status, source: "simulation", remarks: "Synthetic browser-driven simulation; not a field observation.", is_published: true, created_by: actor.id }).select().single();
  return result.error ? fail("Unable to save simulation tick", 500) : ok(result.data, 201);
}
