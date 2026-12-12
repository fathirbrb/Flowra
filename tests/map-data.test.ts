import { describe, expect, it } from "vitest";
import { hasVerifiedPoint, latestBySegment, parseMapWindow, sourceLabel, STATUS_COLORS, toJakartaInput } from "@/lib/map-data";
import type { Observation, Segment } from "@/lib/types";

describe("map date windows", () => {
  it("treats date-time inputs as Jakarta time and includes the final minute", () => {
    expect(parseMapWindow("2026-12-12T00:00", "2026-12-12T00:00")).toEqual({
      fromIso: "2026-12-11T17:00:00.000Z",
      toIso: "2026-12-11T17:00:59.999Z",
    });
    expect(toJakartaInput(new Date("2026-12-11T17:00:00.000Z"))).toBe("2026-12-12T00:00");
  });

  it("rejects invalid dates, reversed windows, and more than 90 days", () => {
    expect(parseMapWindow("2026-02-30T12:00", "2026-03-01T12:00")).toBeNull();
    expect(parseMapWindow("2026-12-12T12:00", "2026-12-11T12:00")).toBeNull();
    expect(parseMapWindow("2026-01-01T00:00", "2026-04-02T00:00")).toBeNull();
  });
});

describe("map record display", () => {
  const point = { id: "a", latitude: -5.38, longitude: 105.26, geometry_verified: true } as Segment;

  it("plots only verified, valid coordinates", () => {
    expect(hasVerifiedPoint(point)).toBe(true);
    expect(hasVerifiedPoint({ ...point, geometry_verified: false })).toBe(false);
    expect(hasVerifiedPoint({ ...point, longitude: 181 })).toBe(false);
  });

  it("uses each segment's newest observation and labels simulation", () => {
    const older = { id: "old", road_segment_id: "a", observed_at: "2026-12-11T10:00:00Z", status: "heavy", source: "simulation" } as Observation;
    const newer = { id: "new", road_segment_id: "a", observed_at: "2026-12-11T11:00:00Z", status: "smooth", source: "manual_observation" } as Observation;
    expect(latestBySegment([older, newer, older]).a.id).toBe("new");
    expect(sourceLabel(older.source)).toBe("Synthetic simulation");
    expect(STATUS_COLORS.heavy).not.toBe(STATUS_COLORS.smooth);
    expect(STATUS_COLORS.none).not.toBe(STATUS_COLORS.heavy);
  });
});
