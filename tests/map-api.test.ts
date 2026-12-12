import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireActor } = vi.hoisted(() => ({ requireActor: vi.fn() }));
vi.mock("@/lib/api", async original => ({ ...(await original<typeof import("@/lib/api")>()), requireActor }));
import { GET } from "@/app/api/map-data/route";

const window = "from=2026-12-11T08%3A00&to=2026-12-11T09%3A00";
const segmentId = "ea86d143-3fd9-4461-9cf7-a74807cdf557";

describe("map-data API", () => {
  beforeEach(() => requireActor.mockReset());

  it("requires an approved signed-in actor", async () => {
    requireActor.mockResolvedValue({ actor: null, error: new Response("unauthorized", { status: 401 }) });
    expect((await GET(new Request(`http://localhost/api/map-data?${window}`))).status).toBe(401);
  });

  it("returns a genuine empty state without querying observations", async () => {
    const from = vi.fn((table: string) => table === "road_segments"
      ? { select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }
      : { select: () => ({ eq: () => ({ single: async () => ({ data: { id: 1 }, error: null }) }) }) });
    requireActor.mockResolvedValue({ actor: { role: "admin", db: { from } }, error: null });

    const response = await GET(new Request(`http://localhost/api/map-data?${window}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ segments: [], observations: [], total: 0, canConfigure: true });
    expect(from).not.toHaveBeenCalledWith("traffic_observations");
  });

  it("returns stored observation status and source for the selected segment", async () => {
    const observation = { id: "observation-1", road_segment_id: segmentId, observed_at: "2026-12-11T01:30:00Z", status: "heavy", source: "simulation", vehicle_count: 120, average_speed_kmh: 15 };
    const limit = vi.fn(async () => ({ data: [observation], count: 1, error: null }));
    const query = { gte: () => ({ lte: () => ({ in: () => ({ order: () => ({ limit }) }) }) }) };
    const from = vi.fn((table: string) => table === "road_segments"
      ? { select: () => ({ eq: () => ({ order: async () => ({ data: [{ id: segmentId, name: "MBK point", geometry_verified: true, latitude: -5.38, longitude: 105.26 }], error: null }) }) }) }
      : table === "app_settings"
        ? { select: () => ({ eq: () => ({ single: async () => ({ data: { id: 1 }, error: null }) }) }) }
        : { select: () => query });
    requireActor.mockResolvedValue({ actor: { role: "operator", db: { from } }, error: null });

    const response = await GET(new Request(`http://localhost/api/map-data?${window}&segment=${segmentId}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ observations: [observation], total: 1, canConfigure: false });
    expect(limit).toHaveBeenCalledWith(1000);
  });
});
