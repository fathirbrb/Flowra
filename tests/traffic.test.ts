import { describe, expect, it } from "vitest";
import { classifyTraffic, forecastMovingAverage, recommend, vehiclesPerHour } from "@/lib/traffic/rules";
import { simulateObservation } from "@/lib/traffic/simulation";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { observationSchema, settingsSchema } from "@/lib/validation";
import { can } from "@/lib/auth";

describe("traffic validation", () => {
  it("rejects impossible observations and unknown source labels", () => {
    const base = { road_segment_id: "ea86d143-3fd9-4461-9cf7-a74807cdf557", observed_at: "2026-12-10T07:00:00+07:00", vehicle_count: 40, average_speed_kmh: 25, duration_minutes: 15, source: "manual_observation", is_published: true };
    expect(observationSchema.safeParse(base).success).toBe(true);
    expect(observationSchema.safeParse({ ...base, vehicle_count: -1 }).success).toBe(false);
    expect(observationSchema.safeParse({ ...base, duration_minutes: 0 }).success).toBe(false);
    expect(observationSchema.safeParse({ ...base, source: "official_cctv" }).success).toBe(false);
  });
  it("rejects reversed threshold ordering", () => {
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, heavy_speed_kmh: 50 }).success).toBe(false);
  });
});

describe("classification and simulation", () => {
  it("normalizes a window to hourly rate", () => {
    expect(vehiclesPerHour({ vehicle_count: 100, duration_minutes: 15, average_speed_kmh: 50 })).toBe(400);
  });
  it("uses speed or volume to select the most severe status", () => {
    expect(classifyTraffic({ vehicle_count: 30, duration_minutes: 15, average_speed_kmh: 50 }, DEFAULT_SETTINGS)).toBe("smooth");
    expect(classifyTraffic({ vehicle_count: 80, duration_minutes: 15, average_speed_kmh: 50 }, DEFAULT_SETTINGS)).toBe("moderate");
    expect(classifyTraffic({ vehicle_count: 160, duration_minutes: 15, average_speed_kmh: 50 }, DEFAULT_SETTINGS)).toBe("heavy");
    expect(classifyTraffic({ vehicle_count: 30, duration_minutes: 15, average_speed_kmh: 10 }, DEFAULT_SETTINGS)).toBe("heavy");
  });
  it("makes morning peak samples denser than late-night samples", () => {
    const peak = simulateObservation(new Date("2026-12-10T01:00:00Z"), "moderate", () => 0.5);
    const quiet = simulateObservation(new Date("2026-12-10T16:00:00Z"), "moderate", () => 0.5);
    expect(peak.vehicle_count).toBeGreaterThan(quiet.vehicle_count);
  });
});

describe("forecast and recommendation", () => {
  it("forecasts recursively using a fixed moving window", () => {
    expect(forecastMovingAverage([10, 20, 30], 3, 2)).toEqual([20, 23]);
    expect(forecastMovingAverage([10, 20], 3, 1)).toBeNull();
  });
  it("prioritizes anomalous heavy congestion for investigation", () => {
    const draft = recommend({ vehicle_count: 200, duration_minutes: 15, average_speed_kmh: 12, status: "heavy", observed_at: "2026-12-10T08:00:00+07:00" }, 100);
    expect(draft?.priority).toBe("high");
    expect(draft?.title).toContain("unusual");
    expect(recommend({ vehicle_count: 20, duration_minutes: 15, average_speed_kmh: 50, status: "smooth", observed_at: "2026-12-10T08:00:00+07:00" })).toBeNull();
  });
});

describe("authorization policy", () => {
  it("limits administrator actions while allowing operator review", () => {
    expect(can("operator", "manage_users")).toBe(false);
    expect(can("operator", "delete_observation")).toBe(false);
    expect(can("operator", "review")).toBe(true);
    expect(can("admin", "manage_users")).toBe(true);
  });
});
