import { getActor } from "@/lib/auth";
import { ObservationsClient } from "@/components/observations-client";
export default async function ObservationsPage() { const actor = await getActor(); return <ObservationsClient role={actor?.role ?? "operator"} />; }
