"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, BarChart3, BrainCircuit, Camera, Database, Gauge, LogOut, Map, Menu, Settings, ShieldCheck, UserRound, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/primitives";
import type { Role } from "@/lib/types";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: Gauge },
  { href: "/monitoring", label: "Monitoring", icon: Activity },
  { href: "/map", label: "Traffic map", icon: Map },
  { href: "/observations", label: "Observations", icon: Database },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/prediction", label: "Prediction", icon: BrainCircuit },
  { href: "/recommendations", label: "Decision support", icon: ShieldCheck },
  { href: "/cctv", label: "CCTV integration", icon: Camera },
];
export function ConsoleShell({ children, name, role }: { children: React.ReactNode; name: string; role: Role }) {
  const pathname = usePathname(); const router = useRouter(); const [open, setOpen] = useState(false);
  async function logout() { await createClient().auth.signOut(); router.push("/login"); router.refresh(); }
  return <div className="min-h-screen bg-[#07131b] md:flex">
    <aside className={`${open ? "block" : "hidden"} fixed inset-0 z-30 w-full bg-[#0b1e27] p-5 md:sticky md:top-0 md:block md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-r md:border-[#34515b]`}>
      <div className="mb-10 flex items-center justify-between"><Link href="/dashboard" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-white"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link><button className="md:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X /></button></div>
      <div className="atlas-kicker mb-4 px-3 text-[#91b9bf]">Workspace / MBK</div>
      <nav className="space-y-1">{navigation.map(item => <Link key={item.href} onClick={() => setOpen(false)} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${pathname === item.href ? "bg-[#b4e4df] font-semibold text-[#09232a]" : "text-[#a9c1c5] hover:bg-[#19343e] hover:text-white"}`}><item.icon className="h-4 w-4" />{item.label}</Link>)}
        {role === "admin" && <><div className="atlas-kicker px-3 pb-2 pt-6 text-[#91b9bf]">Administration</div><Link onClick={() => setOpen(false)} href="/users" aria-current={pathname === "/users" ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${pathname === "/users" ? "bg-[#b4e4df] font-semibold text-[#09232a]" : "text-[#a9c1c5] hover:bg-[#19343e] hover:text-white"}`}><Users className="h-4 w-4" />User management</Link><Link onClick={() => setOpen(false)} href="/settings" aria-current={pathname === "/settings" ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${pathname === "/settings" ? "bg-[#b4e4df] font-semibold text-[#09232a]" : "text-[#a9c1c5] hover:bg-[#19343e] hover:text-white"}`}><Settings className="h-4 w-4" />Settings</Link></>}
      </nav><div className="mt-8 space-y-3 border-t border-[#34515b] pt-5"><Link href="/profile" className="flex items-center gap-2 text-sm text-[#a9c1c5] hover:text-white"><UserRound className="h-4 w-4" />My profile</Link><Link href="/" className="block text-sm text-[#a9c1c5] hover:text-white">Traffic atlas ↗</Link></div>
    </aside>
    <div className="min-w-0 flex-1"><header className="flex h-17 items-center justify-between border-b border-[#34515b] px-5 md:px-8"><button className="md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu /></button><div className="atlas-kicker hidden text-[#91b9bf] md:block">Study area 01 / Bandar Lampung</div><div className="flex items-center gap-3"><div className="text-right text-sm"><div className="font-semibold text-white">{name}</div><div className="capitalize text-[#9cb7bc]">{role}</div></div><Button variant="ghost" className="px-2" onClick={logout} aria-label="Sign out"><LogOut className="h-4 w-4" /></Button></div></header><main className="mx-auto max-w-7xl p-5 md:p-8">{children}</main></div>
  </div>;
}
