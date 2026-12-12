import { requireActor, fail, ok } from "@/lib/api";
import { MAP_RECORD_LIMIT, parseMapWindow, toJakartaInput } from "@/lib/map-data";
import type { Observation, Segment, Settings } from "@/lib/types";

export async function GET(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;

  const params = new URL(request.url).searchParams;
  const now = new Date();
  const from = params.get("from") ?? toJakartaInput(new Date(now.getTime() - 30 * 86400000));
  const to = params.get("to") ?? toJakartaInput(now);
  const window = parseMapWindow(from, to);
  if (!window) return fail("Choose a valid date and time range of at most 90 days", 400);

  const segmentId = params.get("segment");
  if (segmentId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segmentId)) return fail("Invalid road segment", 400);

  const [roads, rules] = await Promise.all([
    actor.db.from("road_segments").select("*").eq("active", true).order("name"),
    actor.db.from("app_settings").select("*").eq("id", 1).single(),
  ]);
  if (roads.error) return fail("Unable to load road segments", 500);
  if (rules.error) return fail("Unable to load classification settings", 500);
  const segments = (roads.data ?? []) as Segment[];
  if (segmentId && !segments.some(segment => segment.id === segmentId)) return fail("Road segment not found", 404);

  let observations: Observation[] = [];
  let total = 0;
  if (segments.length) {
    const query = actor.db.from("traffic_observations")
      .select("id,road_segment_id,observed_at,vehicle_count,average_speed_kmh,duration_minutes,source,status,remarks,is_published,created_at", { count: "exact" })
      .gte("observed_at", window.fromIso).lte("observed_at", window.toIso)
      .in("road_segment_id", segmentId ? [segmentId] : segments.map(segment => segment.id))
      .order("observed_at", { ascending: false }).limit(MAP_RECORD_LIMIT);
    const result = await query;
    if (result.error) return fail("Unable to load map observations", 500);
    observations = (result.data ?? []) as Observation[];
    total = result.count ?? observations.length;
  }

  return ok({ segments, observations, settings: rules.data as Settings, total, limit: MAP_RECORD_LIMIT, canConfigure: actor.role === "admin" });
}
