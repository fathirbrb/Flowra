"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { fetchJson } from "@/components/shared";
import { ResearchEvidence } from "@/components/research-evidence";
import type { PublicDaily } from "@/lib/types";

type Period = 7 | 30 | 90;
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

function summarize(items: PublicDaily[]): SegmentSummary[] {
  const bySegment = new Map<string, SegmentSummary>();
  for (const row of items) {
    const item = bySegment.get(row.road_segment_id) ?? {
      id: row.road_segment_id, name: row.segment_name, observations: 0,
      vehicles: 0, smooth: 0, moderate: 0, heavy: 0, synthetic: 0,
    };
    const count = Number(row.observation_count);
    const moderate = Number(row.moderate_count);
    const heavy = Number(row.heavy_count);
    item.observations += count;
    item.vehicles += Number(row.total_vehicles);
    item.smooth += Math.max(0, count - moderate - heavy);
    item.moderate += moderate;
    item.heavy += heavy;
    item.synthetic += Number(row.simulated_count);
    bySegment.set(item.id, item);
  }
  return [...bySegment.values()].sort((a, b) => b.observations - a.observations);
}

function dateRange(period: Period) {
  const to = new Date();
  const from = new Date(to.getTime() - (period - 1) * 86400000);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function TrafficAtlas() {
  const [period, setPeriod] = useState<Period>(30);
  const [items, setItems] = useState<PublicDaily[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const dates = dateRange(period);
    fetchJson<{ items: PublicDaily[] }>(`/api/public-data?from=${dates.from}&to=${dates.to}`)
      .then(data => { if (active) { setItems(data.items); setError(""); } })
      .catch(cause => { if (active) { setItems([]); setError((cause as Error).message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period, retry]);

  const segments = summarize(items);
  const selected = segments.find(segment => segment.id === selectedId) ?? segments[0];
  const observations = segments.reduce((sum, segment) => sum + segment.observations, 0);
  const synthetic = segments.reduce((sum, segment) => sum + segment.synthetic, 0);
  const latestDay = items.reduce((latest, row) => row.day > latest ? row.day : latest, "");
  const points = segments.slice(0, 5).map((segment, index, visible) => ({
    segment,
    x: visible.length === 1 ? 50 : 17 + index * 66 / (visible.length - 1),
    y: [57, 43, 53, 39, 49][index],
  }));
  const route = points.map((point, index) => `${index ? "L" : "M"}${point.x * 10} ${point.y * 4.2}`).join(" ");

  return <div className="atlas-app min-h-screen">
    <header className="border-b border-[#28404b]">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-5 md:px-12">
        <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-[#ecf2f1]" aria-label="Flowra home"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link>
        <nav className="flex items-center gap-2 text-sm" aria-label="Public navigation">
          <Link href="/" aria-current="page" className="rounded-full bg-[#b4e4df] px-4 py-2 font-semibold text-[#082027]">Atlas</Link>
          <Link href="/open-data" className="rounded-full px-4 py-2 text-[#c9d9dc] hover:bg-[#19303b] hover:text-white">Open data</Link>
          <Link href="/login" className="hidden rounded-full border border-[#46616c] px-4 py-2 text-[#c9d9dc] hover:border-[#b4e4df] hover:text-white sm:inline-flex">Staff access <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
        </nav>
      </div>
    </header>

    <main className="mx-auto max-w-[1400px] px-5 pb-20 pt-11 md:px-12 md:pt-16">
      <div className="mb-9 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div><p className="atlas-kicker mb-5 text-[#91b9bf]">Smart Mobility / Study area 01 / Bandar Lampung</p><h1 className="atlas-title max-w-4xl text-[clamp(3.8rem,9vw,8.5rem)] leading-[0.84] text-[#ecf2f1]">Traffic<br /><span className="text-[#b4e4df]">atlas.</span></h1></div>
        <div className="border-l border-[#577078] pl-5 text-sm leading-6 text-[#b8cbce]"><p className="text-base font-medium text-[#ecf2f1]">Flyover Mall Boemi Kedaton</p><p className="mt-3">A field view of recorded vehicle movement and congestion classifications. Academic prototype; no official government affiliation or live feed.</p></div>
      </div>

      <section aria-label="Schematic traffic field" className="atlas-field relative min-h-[440px] overflow-hidden rounded-2xl border border-[#3a5965] md:min-h-[520px]">
        <div className="atlas-contours absolute inset-0" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#081822]/20 via-transparent to-[#06131c]/90" aria-hidden="true" />
        <div className="relative z-10 flex items-start justify-between gap-4 p-5 md:p-8"><div><p className="atlas-kicker text-[#b4e4df]">Segment field</p><p className="mt-2 max-w-xs text-xs text-[#b8cbce]">Schematic positions · illustrative, not verified road geometry</p></div><span className="rounded-full border border-[#6c898e] bg-[#0b1d27]/80 px-3 py-1.5 text-xs font-medium text-[#d5e9e8]">Historical records · Not live</span></div>

        {!loading && !error && points.length > 0 && <>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true"><path d={route} fill="none" stroke="#a9dcd8" strokeWidth="1.3" strokeDasharray="2 7" strokeLinecap="round" opacity="0.8" /></svg>
          {points.map((point, index) => <button key={point.segment.id} type="button" aria-label={`Select ${point.segment.name}`} aria-pressed={selected?.id === point.segment.id} onClick={() => setSelectedId(point.segment.id)} className={`atlas-station absolute z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-sm font-semibold tabular-nums transition-colors ${selected?.id === point.segment.id ? "border-[#b4e4df] bg-[#b4e4df] text-[#09232a]" : "border-[#a8c8ca] bg-[#09212c]/80 text-[#e3f1f0] hover:bg-[#173943]"}`} style={{ left: `${point.x}%`, top: `${point.y}%` }}><span className="sr-only">Segment </span>{String(index + 1).padStart(2, "0")}</button>)}
        </>}

        <div className="absolute bottom-5 left-5 right-5 z-20 md:bottom-8 md:left-auto md:right-8 md:w-[360px]">
          {loading ? <div className="atlas-readout text-sm text-[#c9d9dc]" role="status">Reading published observations…</div>
            : error ? <div className="atlas-readout"><p className="atlas-kicker text-[#f6b57c]">Data connection</p><h2 className="mt-2 text-lg font-semibold text-white">Observations unavailable</h2><p className="mt-2 text-sm text-[#c9d9dc]">{error}</p><button type="button" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#b4e4df]" onClick={() => { setLoading(true); setRetry(value => value + 1); }}><RefreshCw className="h-4 w-4" />Retry</button></div>
              : !selected ? <div className="atlas-readout"><p className="atlas-kicker text-[#b4e4df]">Database connected</p><h2 className="mt-2 text-lg font-semibold text-white">No published observations yet.</h2><p className="mt-2 text-sm text-[#c9d9dc]">Supabase returned an empty result for this period. The contours are illustrative artwork; no traffic count is being invented.</p></div>
                : <div className="atlas-readout"><p className="atlas-kicker text-[#b4e4df]">Selected segment / {String(segments.indexOf(selected) + 1).padStart(2, "0")}</p><h2 className="mt-2 text-xl font-semibold text-white">{selected.name}</h2><div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#4b646d] pt-3 text-sm"><div><div className="text-2xl font-bold tabular-nums text-white">{selected.observations.toLocaleString("id-ID")}</div><div className="text-[#abc0c3]">observations</div></div><div><div className="text-2xl font-bold tabular-nums text-white">{selected.vehicles.toLocaleString("id-ID")}</div><div className="text-[#abc0c3]">vehicles counted</div></div></div></div>}
        </div>
        <span className="atlas-kicker absolute bottom-5 left-5 z-10 hidden text-[#8eacb3] md:block md:bottom-8 md:left-8">Flowra / 01—MBK / Data schematic</span>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-2" role="group" aria-label="Observation period">{([7, 30, 90] as const).map(days => <button key={days} type="button" aria-pressed={period === days} onClick={() => { setLoading(true); setPeriod(days); }} className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${period === days ? "border-[#b4e4df] bg-[#b4e4df] text-[#09232a]" : "border-[#4b6570] text-[#d1e0e0] hover:border-[#b4e4df]"}`}>{days} days</button>)}</div><p className="text-sm text-[#9bb5b9]">Select a period or a segment to inspect the record.</p></div>

      <div className="mt-14 grid gap-10 border-t border-[#304a54] pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="data-heading"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="atlas-kicker text-[#91b9bf]">Observed data / Summary</p><h2 id="data-heading" className="mt-2 text-3xl font-bold tracking-tight text-[#ecf2f1]">Recorded conditions</h2></div><Link href="/open-data" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b4e4df] hover:text-white">Explore open data <ArrowUpRight className="h-4 w-4" /></Link></div>
          {!loading && !error && segments.length > 0 ? <div className="divide-y divide-[#304a54] border-y border-[#304a54]">{segments.map((segment, index) => <SegmentRow key={segment.id} index={index} segment={segment} selected={selected?.id === segment.id} onSelect={() => setSelectedId(segment.id)} />)}</div> : <p className="py-4 text-sm text-[#a9bfc3]">{loading ? "Loading records…" : error ? "Records are unavailable." : "No published records for this period."}</p>}
        </section>
        <aside className="space-y-5 text-sm leading-6 text-[#a9bfc3]"><h2 className="atlas-kicker text-[#b4e4df]">Reading the atlas</h2><p>Contour lines and station positions are illustrative. Only the counts and classifications come from published observations.</p><div className="border-t border-[#304a54] pt-4"><div className="flex justify-between gap-3"><span>Published observations</span><strong className="tabular-nums text-[#e6f0ef]">{observations.toLocaleString("id-ID")}</strong></div><div className="mt-2 flex justify-between gap-3"><span>Synthetic records</span><strong className="tabular-nums text-[#e6f0ef]">{synthetic.toLocaleString("id-ID")}</strong></div><div className="mt-2 flex justify-between gap-3"><span>Latest data day</span><strong className="tabular-nums text-[#e6f0ef]">{latestDay || "—"}</strong></div></div><p>Counts describe observation windows. They are not a measure of vehicles currently on the road.</p></aside>
      </div>
      <ResearchEvidence />
    </main>
  </div>;
}

function SegmentRow({ segment, index, selected, onSelect }: { segment: SegmentSummary; index: number; selected: boolean; onSelect: () => void }) {
  const percent = (count: number) => segment.observations ? count / segment.observations * 100 : 0;
  return <button type="button" onClick={onSelect} aria-pressed={selected} className={`grid w-full gap-3 py-5 text-left transition-colors md:grid-cols-[2rem_minmax(0,1fr)_220px] md:items-center ${selected ? "text-[#b4e4df]" : "text-[#e6f0ef] hover:text-white"}`}>
    <span className="text-xs font-semibold tabular-nums text-[#8eacb3]">{String(index + 1).padStart(2, "0")}</span>
    <span><strong className="block font-semibold">{segment.name}</strong><span className="mt-1 block text-sm text-[#9bb5b9]">{segment.observations.toLocaleString("id-ID")} observations · {segment.synthetic.toLocaleString("id-ID")} synthetic</span></span>
    <span><span className="flex h-1.5 overflow-hidden rounded-full bg-[#29414a]" role="img" aria-label={`${segment.smooth} smooth, ${segment.moderate} moderate, ${segment.heavy} heavy`}><span className="bg-emerald-400" style={{ width: `${percent(segment.smooth)}%` }} /><span className="bg-amber-400" style={{ width: `${percent(segment.moderate)}%` }} /><span className="bg-red-400" style={{ width: `${percent(segment.heavy)}%` }} /></span><span className="mt-2 flex justify-between gap-2 text-xs text-[#9bb5b9]"><span>Smooth {Math.round(percent(segment.smooth))}%</span><span>Moderate {Math.round(percent(segment.moderate))}%</span><span>Heavy {Math.round(percent(segment.heavy))}%</span></span></span>
  </button>;
}
