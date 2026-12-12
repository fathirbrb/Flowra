import { createClient, configured } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export async function getActor() {
  if (!configured()) return null;
  const db = await createClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await db.from("profiles").select("id,display_name,role,approved").eq("id", user.id).single();
  if (!profile?.approved || (profile.role !== "admin" && profile.role !== "operator")) return null;
  return { id: user.id, email: user.email ?? "", displayName: profile.display_name as string, role: profile.role as Role, db };
}

export function can(role: Role, action: "manage_users" | "manage_segments" | "manage_settings" | "delete_observation" | "manage_observations" | "review") {
  return ["manage_users", "manage_segments", "manage_settings", "delete_observation"].includes(action) ? role === "admin" : true;
}
