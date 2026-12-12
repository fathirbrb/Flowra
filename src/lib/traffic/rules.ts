import type { Settings, Status } from "@/lib/types";

export interface TrafficInput {
  vehicle_count: number;
  average_speed_kmh: number;
  duration_minutes: number;
}

export function vehiclesPerHour(input: TrafficInput): number {
  return Math.round(input.vehicle_count * 60 / input.duration_minutes);
}

export function classifyTraffic(input: TrafficInput, settings: Settings): Status {
  const rate = vehiclesPerHour(input);
  if (input.average_speed_kmh < settings.heavy_speed_kmh || rate >= settings.heavy_vehicles_per_hour) return "heavy";
  if (input.average_speed_kmh < settings.moderate_speed_kmh || rate >= settings.moderate_vehicles_per_hour) return "moderate";
  return "smooth";
}

export function forecastMovingAverage(values: number[], window: number, horizon: number): number[] | null {
  if (values.length < window || window < 2 || horizon < 1 || horizon > 24) return null;
  const series = [...values];
  const forecasts: number[] = [];
  for (let i = 0; i < horizon; i++) {
    const recent = series.slice(-window);
    const next = Math.round(recent.reduce((sum, value) => sum + value, 0) / window);
    forecasts.push(next);
    series.push(next);
  }
  return forecasts;
}

export interface RecommendationDraft {
  title: string;
  rationale: string;
  action: string;
  priority: "low" | "medium" | "high";
}

export function recommend(input: TrafficInput & { status: Status; observed_at: string }, priorHourlyAverage?: number): RecommendationDraft | null {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(new Date(input.observed_at)));
  const rushHour = (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19);
  const unusual = priorHourlyAverage !== undefined && priorHourlyAverage > 0 && input.vehicle_count > priorHourlyAverage * 1.5;
  if (input.status === "heavy") return {
    title: unusual ? "Investigate unusual congestion" : "Review heavy congestion",
    rationale: `Speed ${input.average_speed_kmh} km/h; estimated ${vehiclesPerHour(input)} vehicles/hour${rushHour ? "; rush-hour period" : ""}${unusual ? "; volume exceeds 150% of historical average" : ""}.`,
    action: unusual ? "Check for incidents and consider deploying traffic officers after on-site verification." : "Consider on-site traffic officers and review traffic signal timing.",
    priority: "high",
  };
  if (input.status === "moderate" && rushHour) return {
    title: "Monitor rush-hour buildup",
    rationale: `Moderate congestion during the ${hour < 12 ? "morning" : "afternoon"} peak; estimated ${vehiclesPerHour(input)} vehicles/hour.`,
    action: "Monitor the segment and consider alternate traffic management measures if conditions worsen.",
    priority: "medium",
  };
  return null;
}
