"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { supabasePublishableKey } from "@/lib/supabase/env";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter(); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && supabasePublishableKey());
  async function submit(event: React.FormEvent) { event.preventDefault(); setBusy(true); setError(""); const result = await createClient().auth.signInWithPassword({ email, password }); setBusy(false); if (result.error) setError("Sign in failed. Check your credentials and account role."); else { router.push("/dashboard"); router.refresh(); } }
  return <div className="atlas-app flex min-h-screen items-center justify-center p-5"><Card className="w-full max-w-md p-8"><Link href="/" className="mb-10 flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-white"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link><p className="atlas-kicker text-[#91b9bf]">Staff workspace</p><h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">Sign in</h1><p className="mt-2 text-sm text-[#a9c1c5]">Authorized admin and operator accounts only.</p>{!configured && <p className="mt-5 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-200">Supabase is not configured. Add environment variables to enable sign in.</p>}<form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm">Email<Input className="mt-2" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label className="block text-sm">Password<Input className="mt-2" type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label>{error && <p role="alert" className="text-sm text-red-300">{error}</p>}<Button type="submit" disabled={!configured || busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button></form><Link href="/" className="mt-5 inline-block text-sm text-[#b4e4df] hover:text-white">← Traffic atlas</Link></Card></div>;
}
