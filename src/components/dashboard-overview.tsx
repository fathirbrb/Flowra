"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { PageHeader, formatDate, fetchJson } from "@/components/shared";
import { TrafficMapExplorer } from "@/components/traffic-map-explorer";
import { TrafficCharts } from "@/components/traffic-charts";
import type { MapPayload } from "@/lib/map-data";

type Prediction = { id: string; generated_at: string; forecast_volume: number; horizon_hours: number; method: string; road_segments?: { name: string } | null };
type Recommendation = { id: string; title: string; priority: "low" | "medium" | "high"; review_status: string };

export default function DashboardOverview() {
  const [mapData, setMapData] = useState<MapPayload | null>(null);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [pendingReviews, setPendingReviews] = useState<number | null>(null);
  const [supportError, setSupportError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchJson<{ items: Prediction[] }>("/api/predictions"),
      fetchJson<{ items: Recommendation[]; totalPending: number }>("/api/recommendations"),
    ]).then(([forecast, decisions]) => {
      setPredictions(forecast.items);
      setRecommendations(decisions.items);
      setPendingReviews(decisions.totalPending);
      setSupportError("");
    }).catch(cause => setSupportError((cause as Error).message));
  }, []);

  const observations = mapData?.observations ?? [];
  const vehicleTotal = observations.reduce((sum, item) => sum + item.vehicle_count, 0);
  const averageSpeed = observations.length ? Math.round(observations.reduce((sum, item) => sum + Number(item.average_speed_kmh), 0) / observations.length) : null;
  const heavyCount = observations.filter(item => item.status === "heavy").length;
  const syntheticCount = observations.filter(item => item.source === "simulation").length;
  const distribution = {
    smooth: observations.filter(item => item.status === "smooth").length,
    moderate: observations.filter(item => item.status === "moderate").length,
    heavy: heavyCount,
  };
  const byDay = new Map<string, { day: string; volume: number; speedSum: number; count: number }>();
  for (const item of observations) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(item.observed_at));
    const row = byDay.get(day) ?? { day, volume: 0, speedSum: 0, count: 0 };
    row.volume += item.vehicle_count;
    row.speedSum += Number(item.average_speed_kmh);
    row.count++;
    byDay.set(day, row);
  }
  const daily = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).map(row => ({ day: row.day, volume: row.volume, averageSpeed: Math.round(row.speedSum / row.count) }));

  return <>
    <PageHeader title="Traffic overview" description="Map, indicators, and charts use the same selected observation window. All traffic values are recorded or synthetic; none are live CCTV measurements." action={<Badge tone="blue">Asia/Jakarta</Badge>} />
    <section aria-label="Traffic indicators" className="mb-8 grid gap-y-5 border-y border-[#34515b] py-6 sm:grid-cols-2 xl:grid-cols-4">
      <Indicator label="Observations in selected window" value={mapData ? mapData.total.toLocaleString("id-ID") : "—"} />
      <Indicator label={mapData && mapData.total > mapData.limit ? "Vehicles in shown records" : "Vehicles counted"} value={mapData ? vehicleTotal.toLocaleString("id-ID") : "—"} />
      <Indicator label="Average speed · shown records" value={averageSpeed === null ? "—" : `${averageSpeed} km/h`} />
      <Indicator label="Heavy periods · shown records" value={mapData ? heavyCount.toLocaleString("id-ID") : "—"} />
    </section>

    <TrafficMapExplorer compact onDataChange={setMapData} />

    <section aria-labelledby="history-heading" className="mt-10 border-t border-[#34515b] pt-8"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="atlas-kicker text-[#91b9bf]">Selected observation window</p><h2 id="history-heading" className="mt-2 text-2xl font-bold tracking-[-0.04em] text-white">Historical traffic</h2></div><span className="text-sm text-[#a9c1c5]">{syntheticCount.toLocaleString("id-ID")} synthetic records shown</span></div>{observations.length ? <TrafficCharts daily={daily} distribution={distribution} /> : <Card className="text-sm text-[#a9c1c5]">No observations match this period. The map remains available while staff add verified segments and records.</Card>}</section>

    <div className="mt-8 grid gap-5 lg:grid-cols-2">
      <Card><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-white">Prediction overview</h2><Link href="/prediction" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b4e4df] hover:text-white">Open forecasts <ArrowUpRight className="h-4 w-4" /></Link></div>{predictions[0] ? <div className="mt-5"><div className="text-3xl font-bold tabular-nums text-white">{predictions[0].forecast_volume.toLocaleString("id-ID")}</div><p className="mt-1 text-sm text-[#a9c1c5]">Predicted vehicles · {predictions[0].horizon_hours} hour horizon · {predictions[0].road_segments?.name ?? "Segment"}</p><p className="mt-3 text-xs text-[#9bb5b9]">Simple moving average generated {formatDate(predictions[0].generated_at)}. Not a validated operational forecast.</p></div> : <p className="mt-5 text-sm text-[#a9c1c5]">No forecast has been generated.</p>}</Card>
      <Card><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-white">Decision support</h2><Link href="/recommendations" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b4e4df] hover:text-white">Review queue <ArrowUpRight className="h-4 w-4" /></Link></div><div className="mt-5 text-3xl font-bold tabular-nums text-white">{pendingReviews === null ? "—" : pendingReviews.toLocaleString("id-ID")}</div><p className="mt-1 text-sm text-[#a9c1c5]">Recommendations awaiting human review</p>{recommendations[0] && <p className="mt-4 border-t border-[#34515b] pt-3 text-sm text-[#d5e4e5]">Latest: {recommendations[0].title}</p>}</Card>
    </div>
    {supportError && <p className="mt-4 text-sm text-amber-200" role="status">Forecast or recommendation overview unavailable: {supportError}</p>}
  </>;
}

function Indicator({ label, value }: { label: string; value: string }) {
  return <div className="border-l-2 border-[#46616c] pl-4 first:border-[#b4e4df] sm:pl-5"><div className="text-3xl font-bold tabular-nums tracking-[-0.04em] text-white">{value}</div><div className="mt-1 text-sm text-[#a9c1c5]">{label}</div></div>;
}
