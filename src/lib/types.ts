export type Role = "admin" | "operator";
export type Source = "manual_observation" | "imported_dataset" | "simulation";
export type Status = "smooth" | "moderate" | "heavy";

export interface Segment {
  id: string;
  name: string;
  description: string | null;
  latitude: number;
  longitude: number;
  geometry_verified: boolean;
  active: boolean;
}

export interface Observation {
  id: string;
  road_segment_id: string;
  observed_at: string;
  vehicle_count: number;
  average_speed_kmh: number;
  duration_minutes: number;
  source: Source;
  status: Status;
  remarks: string | null;
  is_published: boolean;
  created_at: string;
  road_segments?: Pick<Segment, "name"> | null;
}

export interface Settings {
  moderate_speed_kmh: number;
  heavy_speed_kmh: number;
  moderate_vehicles_per_hour: number;
  heavy_vehicles_per_hour: number;
  forecast_window: number;
}

export const DEFAULT_SETTINGS: Settings = {
  moderate_speed_kmh: 40,
  heavy_speed_kmh: 20,
  moderate_vehicles_per_hour: 300,
  heavy_vehicles_per_hour: 600,
  forecast_window: 5,
};

export interface PublicDaily {
  day: string;
  road_segment_id: string;
  segment_name: string;
  observation_count: number;
  total_vehicles: number;
  average_speed_kmh: number;
  simulated_count: number;
  heavy_count: number;
  moderate_count: number;
}
