import type { ReactNode } from "react";
import { AlertTriangle, Database, LoaderCircle } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { Status } from "@/lib/types";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-[#34515b] pb-6"><div><p className="atlas-kicker mb-3 text-[#91b9bf]">Flowra / Study area 01</p><h1 className="text-3xl font-bold tracking-[-0.045em] text-white md:text-4xl">{title}</h1>{description && <p className="mt-3 max-w-3xl text-sm leading-6 text-[#a9c1c5]">{description}</p>}</div>{action}</div>;
}
export function DataState({ loading, error, empty, children }: { loading?: boolean; error?: string | null; empty?: boolean; children: ReactNode }) {
  if (loading) return <Card className="flex items-center gap-3 text-slate-300"><LoaderCircle className="h-4 w-4 animate-spin" />Loading data…</Card>;
  if (error) return <Card className="flex items-center gap-3 border-red-500/40 text-red-200"><AlertTriangle className="h-5 w-5" />{error}</Card>;
  if (empty) return <Card className="flex items-center gap-3 text-slate-400"><Database className="h-5 w-5" />No data for the selected period. Add an observation or run the labeled simulator.</Card>;
  return <>{children}</>;
}
export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={status === "heavy" ? "red" : status === "moderate" ? "yellow" : "green"}>{status === "heavy" ? "Heavy" : status === "moderate" ? "Moderate" : "Smooth"}</Badge>;
}
export function SourceBadge({ source }: { source: string }) { return <Badge tone={source === "simulation" ? "blue" : "slate"}>{source === "simulation" ? "Synthetic" : source === "manual_observation" ? "Manual" : "Imported"}</Badge>; }
export function formatDate(value: string) { return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value)); }
export function fetchJson<T>(url: string, options?: RequestInit): Promise<T> { return fetch(url, { cache: "no-store", ...options }).then(async response => { const json = await response.json(); if (!response.ok) throw new Error(json.error ?? "Request failed"); return json as T; }); }
