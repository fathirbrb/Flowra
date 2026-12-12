import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { settingsSchema } from "@/lib/validation";

export async function GET() {
  const { actor, error } = await requireActor();
  if (error) return error;
  const result = await actor.db.from("app_settings").select("*").eq("id", 1).single();
  return result.error ? fail("Unable to load settings", 500) : ok(result.data);
}
export async function PATCH(request: Request) {
  const { actor, error } = await requireActor("manage_settings");
  if (error) return error;
  const parsed = settingsSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid traffic thresholds", 400);
  const result = await actor.db.from("app_settings").update(parsed.data).eq("id", 1).select().single();
  return result.error ? fail("Unable to save settings", 500) : ok(result.data);
}
