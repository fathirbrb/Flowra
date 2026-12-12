"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/browser";
import { supabasePublishableKey } from "@/lib/supabase/env";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && supabasePublishableKey());

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      const db = createClient();
      const { data, error: signupError } = await db.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/login` },
      });
      if (signupError) { setError(signupError.message); return; }
      if (data.session) await db.auth.signOut();
      setComplete(true);
    } catch {
      setError("Unable to create an account. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="atlas-app flex min-h-screen items-center justify-center p-5"><Card className="w-full max-w-md p-8">
    <Link href="/" className="mb-10 flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-white"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link>
    <p className="atlas-kicker text-[#91b9bf]">Staff workspace</p>
    <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">Create an account</h1>
    <p className="mt-2 text-sm leading-6 text-[#a9c1c5]">New accounts wait for admin approval before they can access the staff workspace.</p>
    {!configured && <p className="mt-5 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-200">Supabase is not configured. Add environment variables to enable registration.</p>}
    {complete ? <div className="mt-6 border-l-2 border-[#b4e4df] pl-4 text-sm text-[#d1e0e0]" role="status">Account request submitted. Check your email for a confirmation link if required, then wait for admin approval before signing in.</div> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm">Display name<Input className="mt-2" required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="block text-sm">Email<Input className="mt-2" type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="block text-sm">Password<Input className="mt-2" type="password" required minLength={10} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} /></label>
      <label className="block text-sm">Confirm password<Input className="mt-2" type="password" required minLength={10} autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="submit" disabled={!configured || busy} className="w-full">{busy ? "Creating account…" : "Create account"}</Button>
    </form>}
    <Link href="/login" className="mt-5 inline-block text-sm text-[#b4e4df] hover:text-white">Already have an account? Sign in</Link>
  </Card></div>;
}
