"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine } from "lucide-react";
import { Badge, Button, Card, Input, Select, Table } from "@/components/ui/primitives";
import { DataState, PageHeader, fetchJson } from "@/components/shared";
import { ResearchEvidence } from "@/components/research-evidence";
import type { PublicDaily, Segment } from "@/lib/types";

export default function OpenDataPage() {
  const [items, setItems] = useState<PublicDaily[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [segment, setSegment] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (segment) params.set("segment", segment);
  const query = params.toString();

  useEffect(() => {
    fetchJson<{ items: Segment[] }>("/api/segments").then(value => setSegments(value.items)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    fetchJson<{ items: PublicDaily[] }>(`/api/public-data?${query}`)
      .then(value => { if (active) { setItems(value.items); setError(""); } })
      .catch(cause => { if (active) { setItems([]); setError((cause as Error).message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);

  return <div className="atlas-app min-h-screen">
    <header className="border-b border-[#28404b]"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-8">
      <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em] text-white"><span className="atlas-mark" aria-hidden="true">F<span /></span>FLOWRA</Link>
      <nav className="flex items-center gap-2 text-sm" aria-label="Public navigation"><Link href="/" className="rounded-full px-4 py-2 text-[#c9d9dc] hover:bg-[#19303b] hover:text-white">Atlas</Link><Link href="/open-data" aria-current="page" className="rounded-full bg-[#b4e4df] px-4 py-2 font-semibold text-[#082027]">Open data</Link><Link href="/login" className="hidden rounded-full border border-[#46616c] px-4 py-2 text-[#c9d9dc] hover:border-[#b4e4df] hover:text-white sm:inline-flex">Staff access ↗</Link></nav>
    </div></header>

    <main className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader title="Open traffic data" description="Published aggregate observations by day and road segment. This dataset may include synthetic demonstration records and is not a live official traffic feed." action={<a href={`/api/public-data?${query ? `${query}&` : ""}format=csv`}><Button><ArrowDownToLine className="h-4 w-4" />Download CSV</Button></a>} />
      <p className="mb-6 border-l-2 border-[#b4e4df] pl-4 text-sm leading-6 text-[#b4ccd0]">All seed observations are synthetic. The CSV includes a simulated count column so each aggregate can be interpreted correctly. No personal identities are published.</p>
      <Card className="mb-6 grid gap-3 md:grid-cols-3">
        <label className="text-sm text-[#c9d9dc]">From date<Input className="mt-2" type="date" value={from} onChange={event => { setLoading(true); setFrom(event.target.value); }} /></label>
        <label className="text-sm text-[#c9d9dc]">To date<Input className="mt-2" type="date" value={to} onChange={event => { setLoading(true); setTo(event.target.value); }} /></label>
        <label className="text-sm text-[#c9d9dc]">Road segment<Select className="mt-2" value={segment} onChange={event => { setLoading(true); setSegment(event.target.value); }}><option value="">All segments</option>{segments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></label>
      </Card>
      <DataState loading={loading} error={error} empty={!items.length}><Card><Table><thead><tr><th>Day</th><th>Segment</th><th>Observations</th><th>Vehicles</th><th>Avg. speed</th><th>Source</th><th>Heavy periods</th></tr></thead><tbody>{items.map((row, index) => <tr key={`${row.day}-${row.road_segment_id}-${index}`}><td>{row.day}</td><td>{row.segment_name}</td><td>{row.observation_count}</td><td>{row.total_vehicles}</td><td>{row.average_speed_kmh} km/h</td><td>{Number(row.simulated_count) > 0 ? <Badge tone="blue">{row.simulated_count} synthetic</Badge> : <Badge>Non-synthetic</Badge>}</td><td>{row.heavy_count}</td></tr>)}</tbody></Table></Card></DataState>
      <p className="mt-5 text-xs text-[#8eacb3]">Counts represent recorded vehicles during observation windows. Segment points in the initial seed are illustrative and unverified. Date grouping uses Asia/Jakarta time.</p>
      <ResearchEvidence full />
    </main>
  </div>;
}
