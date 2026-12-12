import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { createClient, configured } from "@/lib/supabase/server";
import { segmentSchema } from "@/lib/validation";

export async function GET() {
  if (!configured()) return fail("Supabase is not configured", 503);
  const db = await createClient();
  const { data, error } = await db.from("road_segments").select("*").order("name");
  if (error?.code === "PGRST205") return fail("Flowra database schema is not initialized. Run the SQL migration in Supabase; see README setup.", 503);
  if (error?.code === "42501") return fail("Flowra database API permissions are missing. Run migration 0002_api_grants.sql in Supabase.", 503);
  return error ? fail("Unable to load segments", 500) : ok({ items: data });
}

export async function POST(request: Request) {
  const { actor, error } = await requireActor("manage_segments");
  if (error) return error;
  const parsed = segmentSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid segment details", 400);
  const result = await actor.db.from("road_segments").insert(parsed.data).select().single();
  return result.error ? fail("Unable to create segment", 500) : ok(result.data, 201);
}
