"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { DataState, formatDate, PageHeader, SourceBadge, StatusBadge, fetchJson } from "@/components/shared";
import { TrafficCharts } from "@/components/traffic-charts";
import type { Observation } from "@/lib/types";

interface Analytics {
  sampleCount: number;
  totalInWindow: number;
  averageVolume: number;
  averageSpeed: number;
  latest: Observation | null;
  distribution: { smooth: number; moderate: number; heavy: number };
  daily: { day: string; volume: number; averageSpeed: number }[];
  alerts: Observation[];
  syntheticCount: number;
  windowDays: number;
}

export default function DashboardOverview() {
  const [data, setData] = useState<Analytics | null>(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchJson<Analytics>("/api/analytics"),
      fetchJson<{ totalPending: number }>("/api/recommendations"),
    ]).then(([analytics, recommendations]) => {
      setData(analytics);
      setPending(recommendations.totalPending);
    }).catch(cause => setError((cause as Error).message));
  }, []);

  return <>
    <PageHeader title="Traffic overview" description="Recorded conditions in the MBK study area over the last 30 days. Figures are historical or synthetic, not a live official feed." action={<Badge tone="blue">Asia/Jakarta</Badge>} />
    <DataState loading={!data && !error} error={error} empty={data?.sampleCount === 0}>
      {data && <>
        <section aria-label="Traffic indicators" className="mb-6 grid gap-y-5 border-y border-slate-700/80 py-6 sm:grid-cols-2 xl:grid-cols-4">
          <Indicator label="Observations" value={data.totalInWindow.toLocaleString("id-ID")} />
          <Indicator label="Avg. vehicles per observation" value={data.averageVolume.toLocaleString("id-ID")} />
          <Indicator label="Avg. speed" value={`${data.averageSpeed} km/h`} />
          <Indicator label="Pending reviews" value={pending.toLocaleString("id-ID")} />
        </section>

        <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <Card className="border-[#7aaba9]">
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-semibold text-white">Latest observation</h2><Link href="/observations" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b4e4df] hover:text-white">View records <ArrowRight className="h-4 w-4" /></Link></div>
            <div className="text-xl font-semibold text-white">{data.latest?.road_segments?.name ?? "Unknown segment"}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2">{data.latest && <><StatusBadge status={data.latest.status} /><SourceBadge source={data.latest.source} /><span className="text-sm text-slate-400">{formatDate(data.latest.observed_at)}</span></>}</div>
            {data.latest && <p className="mt-4 text-sm text-slate-300">{data.latest.vehicle_count} vehicles in {data.latest.duration_minutes} minutes · {data.latest.average_speed_kmh} km/h average speed</p>}
          </Card>
          <Card className="flex flex-col justify-between">
            <div><h2 className="font-semibold text-white">Decision queue</h2><p className="mt-3 text-3xl font-bold tabular-nums text-white">{pending}</p><p className="mt-1 text-sm text-slate-400">Recommendations awaiting human review</p></div>
            <Link href="/recommendations" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#b4e4df] hover:text-white">Review suggestions <ArrowRight className="h-4 w-4" /></Link>
          </Card>
        </div>

        <div className="mb-6 text-sm text-slate-400">{data.syntheticCount.toLocaleString("id-ID")} of {data.sampleCount.toLocaleString("id-ID")} sampled observations are synthetic. Charts use up to 5,000 stored rows.</div>
        <TrafficCharts daily={data.daily} distribution={data.distribution} />

        <section className="mt-8" aria-labelledby="alerts-heading"><div className="mb-3 flex items-center justify-between gap-3"><h2 id="alerts-heading" className="text-lg font-semibold text-white">Recent heavy periods</h2><Link href="/monitoring" className="text-sm font-semibold text-[#b4e4df] hover:text-white">Open monitoring</Link></div><div className="divide-y divide-slate-700/80 border-y border-slate-700/80">{data.alerts.length ? data.alerts.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><span className="font-medium text-white">{item.road_segments?.name ?? "Segment"}</span><span className="ml-2 text-slate-400">{formatDate(item.observed_at)}</span></div><div className="flex gap-2"><SourceBadge source={item.source} /><StatusBadge status={item.status} /></div></div>) : <p className="py-4 text-sm text-slate-400">No heavy observations were recorded in this window.</p>}</div></section>
      </>}
    </DataState>
  </>;
}

function Indicator({ label, value }: { label: string; value: string }) {
  return <div className="border-l-2 border-[#46616c] pl-4 first:border-[#b4e4df] sm:pl-5"><div className="text-3xl font-bold tabular-nums tracking-[-0.04em] text-white">{value}</div><div className="mt-1 text-sm text-[#a9c1c5]">{label}</div></div>;
}
