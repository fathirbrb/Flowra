import { z } from "zod";
import { requireActor, fail, ok, parseJson } from "@/lib/api";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { actor, error } = await requireActor("manage_users");
  if (error) return error;
  const parsed = z.object({ display_name: z.string().trim().min(2).max(100).optional(), role: z.enum(["admin", "operator"]).optional(), approved: z.boolean().optional() }).safeParse(await parseJson(request));
  if (!parsed.success || !Object.keys(parsed.data).length) return fail("Invalid profile change", 400);
  const { id } = await params;
  if (id === actor.id && (parsed.data.role === "operator" || parsed.data.approved === false)) return fail("You cannot remove your own admin access", 409);
  const result = await actor.db.from("profiles").update(parsed.data).eq("id", id).select("id,display_name,role,approved").single();
  return result.error ? fail("Unable to update user", 500) : ok(result.data);
}
