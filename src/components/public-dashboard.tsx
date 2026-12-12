"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, RefreshCw, TrafficCone } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { fetchJson } from "@/components/shared";
import type { PublicDaily } from "@/lib/types";

interface SegmentSummary {
  id: string;
  name: string;
  observations: number;
  vehicles: number;
  smooth: number;
  moderate: number;
  heavy: number;
  synthetic: number;
}

function summarizeSegments(items: PublicDaily[]): SegmentSummary[] {
  const summaries = new Map<string, SegmentSummary>();
  for (const row of items) {
    const entry = summaries.get(row.road_segment_id) ?? {
      id: row.road_segment_id, name: row.segment_name, observations: 0,
      vehicles: 0, smooth: 0, moderate: 0, heavy: 0, synthetic: 0,
    };
    const observations = Number(row.observation_count);
    const heavy = Number(row.heavy_count);
    const moderate = Number(row.moderate_count);
    entry.observations += observations;
    entry.vehicles += Number(row.total_vehicles);
    entry.heavy += heavy;
    entry.moderate += moderate;
    entry.smooth += Math.max(0, observations - heavy - moderate);
    entry.synthetic += Number(row.simulated_count);
    summaries.set(row.road_segment_id, entry);
  }
  return [...summaries.values()].sort((a, b) => b.observations - a.observations);
}

export function PublicDashboard() {
  const [items, setItems] = useState<PublicDaily[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetchJson<{ items: PublicDaily[] }>("/api/public-data")
      .then(data => { if (active) { setItems(data.items); setError(""); } })
      .catch(cause => { if (active) setError((cause as Error).message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const segments = summarizeSegments(items);
  const observations = segments.reduce((total, row) => total + row.observations, 0);
  const vehicles = segments.reduce((total, row) => total + row.vehicles, 0);
  const synthetic = segments.reduce((total, row) => total + row.synthetic, 0);
  const latestDay = items.length ? items.reduce((latest, row) => row.day > latest ? row.day : latest, "") : null;

  return <div className="min-h-screen bg-[#081323]">
    <header className="border-b border-slate-700/70 bg-[#0c1b2e]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold text-white"><span className="rounded-lg bg-blue-500 p-2"><TrafficCone className="h-5 w-5" /></span>Flowra</Link>
        <nav aria-label="Public navigation" className="flex items-center gap-4 text-sm md:gap-6">
          <Link href="/open-data" className="text-slate-300 hover:text-white">Open data</Link>
          <Link href="/login" className="rounded-lg border border-slate-500 px-3 py-2 font-semibold text-white hover:border-blue-300 hover:bg-slate-800">Staff login</Link>
        </nav>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-5 pb-16 pt-10 md:px-8 md:pt-14">
      <div className="max-w-3xl">
        <p className="mb-3 text-sm font-semibold text-blue-300">Bandar Lampung · Flyover Mall Boemi Kedaton</p>
        <h1 className="text-3xl font-bold tracking-tight text-white md:text-5xl">Traffic observation summary</h1>
        <p className="mt-4 text-base leading-7 text-slate-300">A public view of recorded traffic volumes and congestion periods in the MBK study area. The figures describe historical observations and may include synthetic demonstrations.</p>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-slate-700/80 py-3 text-sm text-slate-300">
        <span>Academic Smart City prototype · No official government affiliation</span>
        <span>Recent 30-day window · Asia/Jakarta</span>
      </div>

      {loading ? <div className="mt-8 space-y-4" role="status" aria-live="polite"><div className="h-24 animate-pulse rounded-lg bg-slate-800 motion-reduce:animate-none" /><div className="h-48 animate-pulse rounded-lg bg-slate-800 motion-reduce:animate-none" /><span className="sr-only">Loading traffic data</span></div>
        : error ? <section className="mt-8 max-w-3xl rounded-xl border border-amber-500/30 bg-amber-500/10 p-6" role="alert"><AlertTriangle className="mb-4 h-6 w-6 text-amber-300" /><h2 className="text-lg font-semibold text-white">Traffic data is unavailable</h2><p className="mt-2 text-sm leading-6 text-slate-300">{error}</p><Button variant="secondary" className="mt-5" onClick={() => { setLoading(true); setRetry(value => value + 1); }}><RefreshCw className="h-4 w-4" />Try again</Button></section>
          : items.length === 0 ? <section className="mt-8 max-w-3xl rounded-xl border border-slate-700 bg-[#102036] p-6"><h2 className="text-lg font-semibold">No published observations yet</h2><p className="mt-2 text-sm leading-6 text-slate-300">This study area has no public aggregate records in the recent 30-day window. Check the data catalog for another date range.</p><Link href="/open-data" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-300">Browse open data <ArrowRight className="h-4 w-4" /></Link></section>
            : <>
              <section aria-label="Recorded totals" className="grid gap-y-6 border-b border-slate-700/80 py-9 sm:grid-cols-3">
                <Metric value={observations.toLocaleString("id-ID")} label="Published observations" />
                <Metric value={vehicles.toLocaleString("id-ID")} label="Vehicles counted across observation windows" />
                <Metric value={String(segments.length)} label="Segments with data" />
              </section>

              <div className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,1fr)_280px]">
                <section aria-labelledby="segment-heading">
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 id="segment-heading" className="text-xl font-semibold text-white">Recorded conditions by segment</h2><p className="mt-1 text-sm text-slate-400">Share of observations classified smooth, moderate, or heavy.</p></div><Link href="/open-data" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:text-blue-200">Explore data <ArrowRight className="h-4 w-4" /></Link></div>
                  <div className="divide-y divide-slate-700/80 border-y border-slate-700/80">{segments.map(segment => <SegmentRow key={segment.id} segment={segment} />)}</div>
                </section>

                <aside className="h-fit border-l-2 border-blue-400 pl-5 text-sm text-slate-300">
                  <h2 className="font-semibold text-white">How to read this data</h2>
                  <dl className="mt-5 space-y-4"><div><dt className="text-slate-400">Latest published day</dt><dd className="mt-1 font-semibold text-white">{latestDay}</dd></div><div><dt className="text-slate-400">Synthetic observations</dt><dd className="mt-1 font-semibold text-white">{synthetic.toLocaleString("id-ID")} of {observations.toLocaleString("id-ID")}</dd></div></dl>
                  <p className="mt-5 leading-6">These summaries are historical. They do not report current road conditions. Initial map points are illustrative until verified.</p>
                </aside>
              </div>
            </>}
    </main>
  </div>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return <div className="border-l-2 border-slate-600 pl-4 first:border-blue-400 sm:pl-5"><div className="text-3xl font-bold tabular-nums text-white md:text-4xl">{value}</div><div className="mt-2 max-w-48 text-sm leading-5 text-slate-400">{label}</div></div>;
}

function SegmentRow({ segment }: { segment: SegmentSummary }) {
  const percent = (count: number) => segment.observations ? count / segment.observations * 100 : 0;
  return <div className="grid gap-4 py-5 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
    <div><h3 className="font-semibold text-white">{segment.name}</h3><p className="mt-1 text-sm text-slate-400">{segment.observations.toLocaleString("id-ID")} observations · {segment.vehicles.toLocaleString("id-ID")} vehicles{segment.synthetic ? ` · ${segment.synthetic.toLocaleString("id-ID")} synthetic` : ""}</p></div>
    <div><div className="flex h-2 overflow-hidden rounded-full bg-slate-700" role="img" aria-label={`${segment.smooth} smooth, ${segment.moderate} moderate, ${segment.heavy} heavy observations`}><span className="bg-emerald-400" style={{ width: `${percent(segment.smooth)}%` }} /><span className="bg-amber-400" style={{ width: `${percent(segment.moderate)}%` }} /><span className="bg-red-400" style={{ width: `${percent(segment.heavy)}%` }} /></div><div className="mt-2 flex justify-between gap-2 text-xs text-slate-300"><span>Smooth {Math.round(percent(segment.smooth))}%</span><span>Moderate {Math.round(percent(segment.moderate))}%</span><span>Heavy {Math.round(percent(segment.heavy))}%</span></div></div>
  </div>;
}
