import { getActor } from "@/lib/auth";
import { Badge, Card } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shared";

export default async function ProfilePage() {
  const actor = await getActor();
  return <><PageHeader title="My profile" description="Your staff identity and access role are managed through Supabase Auth and the administrator workspace." /><Card className="max-w-xl space-y-5"><div><div className="text-xs uppercase tracking-widest text-slate-500">Display name</div><div className="mt-1 font-semibold">{actor?.displayName}</div></div><div><div className="text-xs uppercase tracking-widest text-slate-500">Email</div><div className="mt-1">{actor?.email}</div></div><div><div className="text-xs uppercase tracking-widest text-slate-500">Role</div><Badge tone="blue" className="mt-1 capitalize">{actor?.role}</Badge></div></Card></>;
}
