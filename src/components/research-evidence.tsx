import { ArrowUpRight } from "lucide-react";
import { mbkFieldReport, mbkResearch } from "@/lib/reference-data";

const format = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 3 });

export function ResearchEvidence({ full = false }: { full?: boolean }) {
  const mbk = mbkResearch.rows[5];
  return <section aria-labelledby="research-heading" className="mt-14 border-t border-[#304a54] pt-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="atlas-kicker text-[#91b9bf]">Published research / Historical</p><h2 id="research-heading" className="mt-2 text-3xl font-bold tracking-tight text-[#ecf2f1]">Research evidence</h2></div>
      <a href={mbkResearch.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b4e4df] hover:text-white">Read the published study <ArrowUpRight className="h-4 w-4" /></a>
    </div>
    <p className="max-w-3xl text-sm leading-6 text-[#a9c1c5]">A {mbkResearch.surveyYear} road survey published by {mbkResearch.source} in {mbkResearch.publicationYear} measured passenger car equivalents near Mall Boemi Kedaton. These historical values are separate from Flowra records and do not describe current traffic.</p>
    {full ? <div className="mt-6 overflow-x-auto border-y border-[#304a54]"><table className="min-w-[600px] w-full text-left text-sm"><thead><tr className="text-[#9bb5b9]"><th className="px-3 py-3 font-semibold">Survey location</th><th className="px-3 py-3 text-right font-semibold">Morning</th><th className="px-3 py-3 text-right font-semibold">Midday</th><th className="px-3 py-3 text-right font-semibold">Evening</th></tr></thead><tbody>{mbkResearch.rows.map(row => <tr key={row.location} className="border-t border-[#304a54]"><th scope="row" className="px-3 py-3 font-medium text-white">{row.location}</th><td className="px-3 py-3 text-right tabular-nums">{format(row.morning)}</td><td className="px-3 py-3 text-right tabular-nums">{format(row.midday)}</td><td className="px-3 py-3 text-right tabular-nums">{format(row.evening)}</td></tr>)}</tbody></table></div>
      : <div className="mt-7 grid gap-4 sm:grid-cols-3">{[["Morning", mbk.morning], ["Midday", mbk.midday], ["Evening", mbk.evening]].map(([label, value]) => <div key={label} className="border-l-2 border-[#7aaba9] pl-4"><div className="text-3xl font-bold tabular-nums tracking-[-0.04em] text-white">{format(Number(value))}</div><div className="mt-1 text-sm text-[#9bb5b9]">{label} · {mbkResearch.unit}</div></div>)}</div>}
    <div className="mt-6 flex flex-wrap items-start gap-x-2 gap-y-1 text-sm leading-6 text-[#a9c1c5]"><span>Later field context:</span><a href={mbkFieldReport.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#b4e4df] hover:text-white">{mbkFieldReport.publisher} reported a U-turn traffic trial on {mbkFieldReport.date} <ArrowUpRight className="h-3.5 w-3.5" /></a><span>— the report gives no vehicle counts.</span></div>
  </section>;
}
