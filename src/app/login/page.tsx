"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { supabasePublishableKey } from "@/lib/supabase/env";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && supabasePublishableKey());

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const db = createClient();
      const signedIn = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (signedIn.error || !signedIn.data.user) {
        setError("Sign in failed. Check your email and password, and confirm your email if required.");
        return;
      }
      const { data: profile, error: profileError } = await db.from("profiles").select("approved").eq("id", signedIn.data.user.id).single();
      if (profileError || !profile) {
        await db.auth.signOut();
        setError("Account setup is incomplete. Ask the project owner to apply the database migrations.");
        return;
      }
      if (!profile.approved) {
        await db.auth.signOut();
        setError("Your account is awaiting admin approval.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="atlas-app flex min-h-screen items-center justify-center p-5"><Card className="w-full max-w-md p-8">
    <Link href="/" className="mb-10 flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-white"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link>
    <p className="atlas-kicker text-[#91b9bf]">Staff workspace</p><h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">Sign in</h1>
    <p className="mt-2 text-sm text-[#a9c1c5]">Use your registered email and password.</p>
    {!configured && <p className="mt-5 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-200">Supabase is not configured. Add environment variables to enable sign in.</p>}
    <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm">Email<Input className="mt-2" type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label><label className="block text-sm">Password<Input className="mt-2" type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label>{error && <p role="alert" className="text-sm text-red-300">{error}</p>}<Button type="submit" disabled={!configured || busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button></form>
    <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm"><Link href="/signup" className="text-[#b4e4df] hover:text-white">Create an account</Link><Link href="/" className="text-[#a9c1c5] hover:text-white">← Traffic atlas</Link></div>
  </Card></div>;
}
