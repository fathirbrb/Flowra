import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { observationSchema } from "@/lib/validation";
import { classifyTraffic } from "@/lib/traffic/rules";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";

export async function GET(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(100000, Number(url.searchParams.get("page")) || 1));
  const size = Math.max(1, Math.min(100, Number(url.searchParams.get("size")) || 20));
  let query = actor.db.from("traffic_observations").select("*,road_segments(name)", { count: "exact" }).order("observed_at", { ascending: false });
  const segment = url.searchParams.get("segment");
  const source = url.searchParams.get("source");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (segment) query = query.eq("road_segment_id", segment);
  if (source && ["manual_observation", "imported_dataset", "simulation"].includes(source)) query = query.eq("source", source);
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte("observed_at", `${from}T00:00:00+07:00`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lte("observed_at", `${to}T23:59:59+07:00`);
  const result = await query.range((page - 1) * size, page * size - 1);
  return result.error ? fail("Unable to load observations", 500) : ok({ items: result.data, total: result.count ?? 0, page, size });
}

export async function POST(request: Request) {
  const { actor, error } = await requireActor("manage_observations");
  if (error) return error;
  const parsed = observationSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid observation details", 400);
  const { data: settings } = await actor.db.from("app_settings").select("*").eq("id", 1).single();
  const status = classifyTraffic(parsed.data, (settings ?? DEFAULT_SETTINGS) as Settings);
  const result = await actor.db.from("traffic_observations").insert({ ...parsed.data, status, created_by: actor.id }).select().single();
  return result.error ? fail("Unable to create observation", 500) : ok(result.data, 201);
}
