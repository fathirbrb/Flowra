import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireActor } = vi.hoisted(() => ({ requireActor: vi.fn() }));
vi.mock("@/lib/api", async original => ({ ...(await original<typeof import("@/lib/api")>()), requireActor }));
import { GET, POST } from "@/app/api/observations/route";
import { DELETE } from "@/app/api/observations/[id]/route";

const valid = { road_segment_id: "ea86d143-3fd9-4461-9cf7-a74807cdf557", observed_at: "2026-12-10T07:00:00+07:00", vehicle_count: 160, average_speed_kmh: 45, duration_minutes: 15, source: "manual_observation", is_published: true };

describe("observation route CRUD boundaries", () => {
  beforeEach(() => requireActor.mockReset());
  it("rejects unauthenticated listing and mutation", async () => {
    requireActor.mockResolvedValue({ actor: null, error: new Response("unauthorized", { status: 401 }) });
    expect((await GET(new Request("http://localhost/api/observations"))).status).toBe(401);
    expect((await POST(new Request("http://localhost/api/observations", { method: "POST", body: JSON.stringify(valid) }))).status).toBe(401);
  });
  it("checks validation before attempting a database write", async () => {
    const from = vi.fn(); requireActor.mockResolvedValue({ actor: { id: "u1", db: { from } }, error: null });
    const response = await POST(new Request("http://localhost/api/observations", { method: "POST", body: JSON.stringify({ ...valid, vehicle_count: -5 }) }));
    expect(response.status).toBe(400); expect(from).not.toHaveBeenCalled();
  });
  it("classifies and stores a valid observation under the verified actor", async () => {
    const insert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: { id: "new" }, error: null }) }) }));
    const from = vi.fn((table: string) => table === "app_settings" ? { select: () => ({ eq: () => ({ single: async () => ({ data: null }) }) }) } : { insert });
    requireActor.mockResolvedValue({ actor: { id: "u1", db: { from } }, error: null });
    const response = await POST(new Request("http://localhost/api/observations", { method: "POST", body: JSON.stringify(valid) }));
    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ status: "heavy", created_by: "u1" }));
  });
  it("requires admin permission for deletion", async () => {
    requireActor.mockResolvedValue({ actor: null, error: new Response("forbidden", { status: 403 }) });
    const response = await DELETE(new Request("http://localhost/api/observations/x", { method: "DELETE" }), { params: Promise.resolve({ id: "x" }) });
    expect(response.status).toBe(403); expect(requireActor).toHaveBeenCalledWith("delete_observation");
  });
});
