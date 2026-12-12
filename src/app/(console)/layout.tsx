import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { ConsoleShell } from "@/components/console-shell";

export const dynamic = "force-dynamic";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();
  if (!actor) redirect("/login");
  return <ConsoleShell name={actor.displayName} role={actor.role}>{children}</ConsoleShell>;
}
