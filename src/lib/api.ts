import { NextResponse } from "next/server";
import { getActor, can } from "@/lib/auth";

export function fail(message: string, status: number) { return NextResponse.json({ error: message }, { status }); }
export function ok<T>(data: T, status = 200) { return NextResponse.json(data, { status }); }
export async function requireActor(action?: Parameters<typeof can>[1]) {
  const actor = await getActor();
  if (!actor) return { error: fail("Authentication required", 401), actor: null };
  if (action && !can(actor.role, action)) return { error: fail("Insufficient permissions", 403), actor: null };
  return { actor, error: null };
}
export async function parseJson(request: Request) {
  try { return await request.json() as unknown; } catch { return null; }
}
export function csv(rows: (string | number | null | undefined)[][], filename: string) {
  const content = rows.map(row => row.map(value => {
    const text = String(value ?? "");
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  return new Response(`\uFEFF${content}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" } });
}
