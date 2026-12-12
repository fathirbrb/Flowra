import { z } from "zod";

export const observationSchema = z.object({
  road_segment_id: z.uuid(),
  observed_at: z.iso.datetime({ offset: true }),
  vehicle_count: z.number().int().min(0).max(100000),
  average_speed_kmh: z.number().min(0).max(200),
  duration_minutes: z.number().int().min(1).max(1440),
  source: z.enum(["manual_observation", "imported_dataset", "simulation"]),
  remarks: z.string().max(500).nullable().optional(),
  is_published: z.boolean().default(true),
});

export const segmentSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().max(500).nullable().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  geometry_verified: z.boolean().default(false),
  active: z.boolean().default(true),
});

export const settingsSchema = z.object({
  moderate_speed_kmh: z.number().positive().max(200),
  heavy_speed_kmh: z.number().positive().max(200),
  moderate_vehicles_per_hour: z.number().int().positive().max(100000),
  heavy_vehicles_per_hour: z.number().int().positive().max(100000),
  forecast_window: z.number().int().min(2).max(50),
}).refine(s => s.heavy_speed_kmh < s.moderate_speed_kmh && s.heavy_vehicles_per_hour > s.moderate_vehicles_per_hour, "Heavy thresholds must be stricter than moderate thresholds");

export const reviewSchema = z.object({ review_status: z.enum(["approved", "rejected"]), review_notes: z.string().max(500).nullable().optional() });
export const predictionSchema = z.object({ road_segment_id: z.uuid(), horizon_hours: z.number().int().min(1).max(24) });
export const simulationSchema = z.object({ road_segment_id: z.uuid(), density: z.enum(["low", "moderate", "high"]) });
