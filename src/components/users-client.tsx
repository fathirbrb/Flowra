"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Input, Select, Table } from "@/components/ui/primitives";
import { DataState, formatDate, PageHeader, fetchJson } from "@/components/shared";
import type { Role } from "@/lib/types";

type Profile = { id: string; display_name: string; role: Role; approved: boolean; created_at: string };

export function UsersClient() {
  const [items, setItems] = useState<Profile[]>([]);
  const [available, setAvailable] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("operator");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const value = await fetchJson<{ items: Profile[]; invitationsAvailable: boolean }>("/api/users");
      setItems(value.items);
      setAvailable(value.invitationsAvailable);
      setError("");
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    fetchJson<{ items: Profile[]; invitationsAvailable: boolean }>("/api/users")
      .then(value => { setItems(value.items); setAvailable(value.invitationsAvailable); })
      .catch(cause => setError((cause as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      await fetchJson("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, display_name: name, role }) });
      setNotice("Invitation requested. Check Supabase Auth email delivery settings.");
      setEmail(""); setName("");
      await load();
    } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  }

  async function update(id: string, change: { role?: Role; approved?: boolean }) {
    setBusy(true); setError(""); setNotice("");
    try {
      await fetchJson(`/api/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) });
      setNotice(change.approved === true ? "Account approved." : change.approved === false ? "Account access suspended." : "User role updated.");
      await load();
    } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  }

  return <>
    <PageHeader title="User management" description="Review new registrations, approve staff access, and assign roles. Public visitors do not need accounts." />
    {notice && <p className="mb-4 rounded-lg bg-emerald-500/15 p-3 text-sm text-emerald-200" role="status">{notice}</p>}
    {error && <p className="mb-4 rounded-lg bg-red-500/15 p-3 text-sm text-red-200" role="alert">{error}</p>}
    <Card className="mb-5"><h2 className="mb-2 font-semibold">Invite staff member</h2><p className="mb-4 text-sm text-slate-400">Invitations require the server-only Supabase service role key and configured email delivery. No key is sent to the browser.</p>
      {available ? <form onSubmit={invite} className="grid gap-3 md:grid-cols-[1fr_1fr_160px_auto]"><Input required type="email" placeholder="Email address" value={email} onChange={event => setEmail(event.target.value)} /><Input required placeholder="Display name" value={name} onChange={event => setName(event.target.value)} /><Select value={role} onChange={event => setRole(event.target.value as Role)}><option value="operator">Operator</option><option value="admin">Admin</option></Select><Button disabled={busy}>Send invitation</Button></form> : <Badge tone="yellow">Invitations unavailable until service role key is configured</Badge>}
    </Card>
    <DataState loading={loading} empty={!items.length}><Card><Table><thead><tr><th>Name</th><th>Role</th><th>Access</th><th>Created</th><th>Change role</th></tr></thead><tbody>{items.map(user => <tr key={user.id}><td>{user.display_name}</td><td><Badge tone={user.role === "admin" ? "blue" : "slate"}>{user.role}</Badge></td><td>{user.approved ? <Button type="button" variant="ghost" disabled={busy} onClick={() => update(user.id, { approved: false })}>Approved · suspend</Button> : <Button type="button" disabled={busy} onClick={() => update(user.id, { approved: true })}>Approve</Button>}</td><td>{formatDate(user.created_at)}</td><td><Select className="max-w-40" value={user.role} disabled={busy} onChange={event => update(user.id, { role: event.target.value as Role })}><option value="operator">Operator</option><option value="admin">Admin</option></Select></td></tr>)}</tbody></Table></Card></DataState>
  </>;
}
