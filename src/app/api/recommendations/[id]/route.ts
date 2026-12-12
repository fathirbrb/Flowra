import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { actor, error } = await requireActor("review");
  if (error) return error;
  const parsed = reviewSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid review", 400);
  const { id } = await params;
  const result = await actor.db.from("traffic_recommendations").update({ ...parsed.data, reviewed_by: actor.id, reviewed_at: new Date().toISOString() }).eq("id", id).eq("review_status", "pending").select().single();
  return result.error ? fail("Recommendation unavailable or already reviewed", 409) : ok(result.data);
}
