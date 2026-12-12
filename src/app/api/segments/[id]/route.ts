import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { segmentSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, { params }: Context) {
  const { actor, error } = await requireActor("manage_segments");
  if (error) return error;
  const parsed = segmentSchema.partial().safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid segment details", 400);
  const { id } = await params;
  const result = await actor.db.from("road_segments").update(parsed.data).eq("id", id).select().single();
  return result.error ? fail("Unable to update segment", 500) : ok(result.data);
}
export async function DELETE(_: Request, { params }: Context) {
  const { actor, error } = await requireActor("manage_segments");
  if (error) return error;
  const { id } = await params;
  const result = await actor.db.from("road_segments").delete().eq("id", id).select("id").single();
  return result.error ? fail("Segment may have observations and cannot be deleted", 409) : ok({ id });
}
