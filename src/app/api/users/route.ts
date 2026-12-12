import { createClient as createAdminClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireActor, fail, ok, parseJson } from "@/lib/api";

export async function GET() {
  const { actor, error } = await requireActor("manage_users");
  if (error) return error;
  const result = await actor.db.from("profiles").select("id,display_name,role,approved,created_at").order("created_at", { ascending: false });
  return result.error ? fail("Unable to load users", 500) : ok({ items: result.data, invitationsAvailable: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) });
}
export async function POST(request: Request) {
  const { error } = await requireActor("manage_users");
  if (error) return error;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return fail("Server account invitation is not configured", 503);
  const parsed = z.object({ email: z.email(), display_name: z.string().trim().min(2).max(100), role: z.enum(["admin", "operator"]) }).safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid invitation details", 400);
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  const invited = await admin.auth.admin.inviteUserByEmail(parsed.data.email);
  if (invited.error || !invited.data.user) return fail("Unable to invite user", 500);
  const result = await admin.from("profiles").upsert({ id: invited.data.user.id, display_name: parsed.data.display_name, role: parsed.data.role, approved: true }, { onConflict: "id" }).select("id,display_name,role,approved").single();
  if (result.error) {
    await admin.auth.admin.deleteUser(invited.data.user.id);
    return fail("Unable to create user profile", 500);
  }
  return ok(result.data, 201);
}
