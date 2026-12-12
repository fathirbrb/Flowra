import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { observationSchema } from "@/lib/validation";
import { classifyTraffic } from "@/lib/traffic/rules";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, { params }: Context) {
  const { actor, error } = await requireActor("manage_observations");
  if (error) return error;
  const { id } = await params;
  const parsed = observationSchema.partial().safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid observation details", 400);
  const existing = await actor.db.from("traffic_observations").select("*").eq("id", id).single();
  if (existing.error || !existing.data) return fail("Observation not found", 404);
  const { data: settings } = await actor.db.from("app_settings").select("*").eq("id", 1).single();
  const merged = { ...existing.data, ...parsed.data };
  const status = classifyTraffic(merged, (settings ?? DEFAULT_SETTINGS) as Settings);
  const result = await actor.db.from("traffic_observations").update({ ...parsed.data, status }).eq("id", id).select().single();
  return result.error ? fail("Unable to update observation", 500) : ok(result.data);
}
export async function DELETE(_: Request, { params }: Context) {
  const { actor, error } = await requireActor("delete_observation");
  if (error) return error;
  const { id } = await params;
  const result = await actor.db.from("traffic_observations").delete().eq("id", id).select("id").single();
  return result.error ? fail("Unable to delete observation", 500) : ok({ id });
}
