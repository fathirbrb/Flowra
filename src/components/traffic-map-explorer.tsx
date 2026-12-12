"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { fetchJson, formatDate, SourceBadge, StatusBadge } from "@/components/shared";
import { hasVerifiedPoint, latestBySegment, sourceLabel, STATUS_COLORS, toJakartaInput, type MapPayload } from "@/lib/map-data";
import type { Observation, Segment } from "@/lib/types";

const LeafletMap = dynamic(() => import("@/components/leaflet-map"), {
  ssr: false,
  loading: () => <div className="flex h-[440px] items-center justify-center rounded-xl border border-[#34515b] bg-[#102630] text-sm text-[#a9c1c5] md:h-[510px]">Loading OpenStreetMap…</div>,
});

type Filter = { from: string; to: string; segment: string };
const initialFilter: Filter = { from: "", to: "", segment: "" };

function urlFor(filter: Filter): string {
  const params = new URLSearchParams();
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (filter.segment) params.set("segment", filter.segment);
  return `/api/map-data?${params.toString()}`;
}

export function TrafficMapExplorer({ compact = false, onDataChange }: { compact?: boolean; onDataChange?: (value: MapPayload | null) => void }) {
  const [draft, setDraft] = useState<Filter>(initialFilter);
  const [applied, setApplied] = useState<Filter>(initialFilter);
  const [data, setData] = useState<MapPayload | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [retry, setRetry] = useState(0);

  function beginLoad() {
    setData(null);
    onDataChange?.(null);
    setLoading(true);
    setError("");
  }

  useEffect(() => {
    let active = true;
    fetchJson<MapPayload>(urlFor(applied))
      .then(value => { if (active) { setData(value); setError(""); onDataChange?.(value); } })
      .catch(cause => { if (active) { setData(null); setError((cause as Error).message); onDataChange?.(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applied, retry, onDataChange]);

  function apply(event: React.FormEvent) {
    event.preventDefault();
    if (Boolean(draft.from) !== Boolean(draft.to)) { setFilterError("Choose both start and end times, or leave both blank for the last 30 days."); return; }
    if (draft.from && draft.from > draft.to) { setFilterError("Start time must be before end time."); return; }
    setFilterError(""); beginLoad(); setSelectedId(draft.segment || null); setApplied({ ...draft });
  }

  function preset(days: 1 | 7 | 30) {
    const now = new Date();
    const next = { ...draft, from: toJakartaInput(new Date(now.getTime() - days * 86400000)), to: toJakartaInput(now) };
    setDraft(next); setApplied(next); setFilterError(""); beginLoad();
  }

  const segments = data?.segments ?? [];
  const shownSegments = applied.segment ? segments.filter(segment => segment.id === applied.segment) : segments;
  const mappedSegments = shownSegments.filter(hasVerifiedPoint);
  const latest = latestBySegment(data?.observations ?? []);
  const selected = segments.find(segment => segment.id === selectedId) ?? null;
  const selectedObservation = selected ? latest[selected.id] : null;
  const trend = selected ? (data?.observations ?? []).filter(item => item.road_segment_id === selected.id).slice(0, 12).reverse() : [];
  const heavy = (data?.observations ?? []).filter(item => item.status === "heavy").slice(0, 4);
  const names = Object.fromEntries(segments.map(segment => [segment.id, segment.name]));

  return <section aria-label="Traffic map explorer" className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="atlas-kicker text-[#91b9bf]">Web GIS / MBK study area</p><h2 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-white md:text-3xl">Traffic map</h2><p className="mt-2 text-sm text-[#a9c1c5]">Latest recorded status in the selected window. No live traffic or CCTV claim.</p></div>{compact && <Link href="/map" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b4e4df] hover:text-white">Open full map <ArrowUpRight className="h-4 w-4" /></Link>}</div>

    <form onSubmit={apply} className="grid gap-3 rounded-xl border border-[#34515b] bg-[#102630] p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(180px,1fr)_auto] md:items-end">
      <label className="text-xs font-semibold text-[#a9c1c5]">From · Asia/Jakarta<Input type="datetime-local" className="mt-1.5" value={draft.from} onChange={event => setDraft({ ...draft, from: event.target.value })} /></label>
      <label className="text-xs font-semibold text-[#a9c1c5]">To · Asia/Jakarta<Input type="datetime-local" className="mt-1.5" value={draft.to} onChange={event => setDraft({ ...draft, to: event.target.value })} /></label>
      <label className="text-xs font-semibold text-[#a9c1c5]">Road segment<Select className="mt-1.5" value={draft.segment} onChange={event => setDraft({ ...draft, segment: event.target.value })}><option value="">All segments</option>{segments.map(segment => <option key={segment.id} value={segment.id}>{segment.name}</option>)}</Select></label>
      <Button type="submit" disabled={loading}>Apply filters</Button>
      <div className="flex flex-wrap items-center gap-2 text-xs md:col-span-4"><span className="mr-1 text-[#8eacb3]">Quick range</span>{([1, 7, 30] as const).map(days => <button type="button" key={days} onClick={() => preset(days)} className="rounded-full border border-[#46616c] px-3 py-1.5 text-[#d0e0e1] hover:border-[#b4e4df]">{days === 1 ? "24 hours" : `${days} days`}</button>)}<button type="button" onClick={() => { setDraft(initialFilter); beginLoad(); setApplied(initialFilter); setSelectedId(null); setFilterError(""); }} className="px-2 py-1.5 text-[#b4e4df] hover:text-white">Reset</button></div>
      {filterError && <p role="alert" className="text-sm text-red-300 md:col-span-4">{filterError}</p>}
    </form>

    <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold text-[#a9c1c5]">Recorded status</span><Legend color={STATUS_COLORS.smooth} label="Smooth" /><Legend color={STATUS_COLORS.moderate} label="Moderate" /><Legend color={STATUS_COLORS.heavy} label="Heavy" /><Legend color={STATUS_COLORS.none} label="No observation" /></div>
    {data && data.total > data.limit && <p className="border-l-2 border-amber-400 pl-3 text-sm text-amber-200" role="status">Showing the most recent {data.limit.toLocaleString("id-ID")} of {data.total.toLocaleString("id-ID")} records. Narrow the date or segment filter for a complete view.</p>}
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200"><span>{error}</span><button type="button" onClick={() => { beginLoad(); setRetry(value => value + 1); }} className="inline-flex items-center gap-1 font-semibold"><RefreshCw className="h-4 w-4" />Retry</button></div>}

    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)]">
      <div className="relative"><LeafletMap segments={mappedSegments} latest={latest} selectedId={selectedId} onSelect={setSelectedId} compact={compact} />
        {!loading && !error && mappedSegments.length === 0 && <div className="pointer-events-none absolute left-4 right-4 top-4 z-[500] max-w-sm rounded-lg border border-[#6a858a] bg-[#0b1e27]/95 p-4 text-sm text-[#d5e4e5]"><p className="font-semibold text-white">{segments.length ? "No verified segment locations" : "No road segments configured"}</p><p className="mt-2 leading-5">{segments.length ? "The stored coordinates have not been verified. They are listed beside the map but are not plotted as real locations." : "The map is centered on Mall Boemi Kedaton. Add a road segment with a verified point before plotting traffic."}</p>{data?.canConfigure && <Link href="/settings" className="pointer-events-auto mt-3 inline-block font-semibold text-[#b4e4df] hover:text-white">Configure segments ↗</Link>}</div>}
      </div>
      <div className="space-y-5"><Card><div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-semibold text-white">Road segments</h3><Badge>{shownSegments.length}</Badge></div>{loading ? <p className="text-sm text-[#a9c1c5]" role="status">Loading records…</p> : shownSegments.length ? <div className="max-h-60 space-y-1 overflow-y-auto">{shownSegments.map(segment => <SegmentButton key={segment.id} segment={segment} observation={latest[segment.id]} selected={selectedId === segment.id} onClick={() => setSelectedId(segment.id)} />)}</div> : <p className="text-sm text-[#a9c1c5]">No segments available. An admin can add one in Settings.</p>}</Card>
        <Card><h3 className="mb-4 font-semibold text-white">Segment details</h3>{selected ? <><div className="text-lg font-semibold text-white">{selected.name}</div><p className="mt-1 text-xs text-[#9bb5b9]">{hasVerifiedPoint(selected) ? "Verified point location" : "Location unverified · not plotted"}</p>{selectedObservation ? <><div className="mt-4 flex flex-wrap gap-2"><StatusBadge status={selectedObservation.status} /><SourceBadge source={selectedObservation.source} />{!selectedObservation.is_published && <Badge>Unpublished</Badge>}</div><dl className="mt-4 grid grid-cols-2 gap-4 border-t border-[#34515b] pt-4 text-sm"><div><dt className="text-[#9bb5b9]">Vehicles counted</dt><dd className="mt-1 text-xl font-bold tabular-nums text-white">{selectedObservation.vehicle_count.toLocaleString("id-ID")}</dd></div><div><dt className="text-[#9bb5b9]">Average speed</dt><dd className="mt-1 text-xl font-bold tabular-nums text-white">{Number(selectedObservation.average_speed_kmh)} <span className="text-sm font-normal">km/h</span></dd></div></dl><p className="mt-4 text-xs leading-5 text-[#a9c1c5]">{formatDate(selectedObservation.observed_at)} · {selectedObservation.duration_minutes} minute observation · {sourceLabel(selectedObservation.source)}</p><Trend observations={trend} /></> : <p className="mt-4 text-sm text-[#a9c1c5]">No observation for this segment in the selected period. Its map point is gray.</p>}</> : <p className="text-sm text-[#a9c1c5]">Select a segment on the map or in the list to inspect its recorded data.</p>}</Card>
        <Card><h3 className="font-semibold text-white">Heavy periods</h3><p className="mt-1 text-xs text-[#9bb5b9]">Recorded in the selected window · not live alerts</p>{heavy.length ? <div className="mt-4 divide-y divide-[#34515b]">{heavy.map(item => <div key={item.id} className="py-3 text-sm"><div className="font-medium text-white">{names[item.road_segment_id] ?? "Road segment"}</div><div className="mt-1 text-xs text-[#a9c1c5]">{formatDate(item.observed_at)} · {sourceLabel(item.source)}</div></div>)}</div> : <p className="mt-4 text-sm text-[#a9c1c5]">No heavy observations in this period.</p>}</Card></div>
    </div>
    <div className="text-xs leading-5 text-[#9bb5b9]">{data?.settings ? <>Classification uses recorded status: heavy when speed is below {Number(data.settings.heavy_speed_kmh)} km/h or volume reaches {Number(data.settings.heavy_vehicles_per_hour)} vehicles/hour; moderate below {Number(data.settings.moderate_speed_kmh)} km/h or from {Number(data.settings.moderate_vehicles_per_hour)} vehicles/hour. These are configurable prototype rules, not scientifically validated thresholds. Changing settings does not retroactively reclassify old observations.</> : "Classification thresholds are unavailable until database settings load."}</div>
  </section>;
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="inline-flex items-center gap-1 rounded-full border border-[#34515b] px-2.5 py-1 text-[#c9d9dc]"><i className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />{label}</span>;
}

function SegmentButton({ segment, observation, selected, onClick }: { segment: Segment; observation?: Observation; selected: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-pressed={selected} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${selected ? "bg-[#23424b] text-white" : "text-[#c9d9dc] hover:bg-[#19343e]"}`}><i className="h-3 w-3 shrink-0 rounded-full" style={{ background: STATUS_COLORS[observation?.status ?? "none"] }} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{segment.name}</span><span className="block text-xs text-[#9bb5b9]">{hasVerifiedPoint(segment) ? observation ? `${observation.status} · ${sourceLabel(observation.source)}` : "No observation" : "Location unverified"}</span></span></button>;
}

function Trend({ observations }: { observations: Observation[] }) {
  if (observations.length < 2) return <p className="mt-4 text-xs text-[#9bb5b9]">More observations are needed for a trend.</p>;
  const max = Math.max(1, ...observations.map(item => item.vehicle_count));
  const points = observations.map((item, index) => `${index * 100 / (observations.length - 1)},${45 - item.vehicle_count * 38 / max}`).join(" ");
  return <div className="mt-4 border-t border-[#34515b] pt-4"><div className="mb-2 text-xs font-semibold text-[#d5e4e5]">Vehicle count · last {observations.length} records</div><svg viewBox="0 0 100 48" preserveAspectRatio="none" role="img" aria-label={`Vehicle count trend from ${observations[0].vehicle_count} to ${observations[observations.length - 1].vehicle_count} vehicles`} className="h-16 w-full"><polyline points={points} fill="none" stroke="#b4e4df" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg><div className="flex justify-between gap-2 text-[11px] text-[#9bb5b9]"><span>{formatDate(observations[0].observed_at)}</span><span>{formatDate(observations[observations.length - 1].observed_at)}</span></div></div>;
}
