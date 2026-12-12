import { requireActor, fail, ok, parseJson } from "@/lib/api";
import { predictionSchema } from "@/lib/validation";
import { forecastMovingAverage } from "@/lib/traffic/rules";
import { DEFAULT_SETTINGS } from "@/lib/types";

export async function GET(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;
  const segment = new URL(request.url).searchParams.get("segment");
  let query = actor.db.from("traffic_predictions").select("*,road_segments(name)").order("generated_at", { ascending: false }).limit(20);
  if (segment) query = query.eq("road_segment_id", segment);
  const result = await query;
  return result.error ? fail("Unable to load predictions", 500) : ok({ items: result.data });
}

export async function POST(request: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;
  const parsed = predictionSchema.safeParse(await parseJson(request));
  if (!parsed.success) return fail("Invalid forecast request", 400);
  const { data: settings } = await actor.db.from("app_settings").select("forecast_window").eq("id", 1).single();
  const window = settings?.forecast_window ?? DEFAULT_SETTINGS.forecast_window;
  const { data, error: dbError } = await actor.db.from("traffic_observations").select("observed_at,vehicle_count").eq("road_segment_id", parsed.data.road_segment_id).order("observed_at", { ascending: false }).limit(1000);
  if (dbError) return fail("Unable to read history", 500);
  const hours = new Map<string, number>();
  for (const row of data ?? []) {
    const hour = new Date(row.observed_at).toISOString().slice(0, 13) + ":00:00Z";
    hours.set(hour, (hours.get(hour) ?? 0) + row.vehicle_count);
  }
  const history = [...hours.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([time, volume]) => ({ time, volume }));
  const forecast = forecastMovingAverage(history.map(h => h.volume), window, parsed.data.horizon_hours);
  if (!forecast) return fail(`Insufficient history: at least ${window} distinct hourly periods are required`, 422);
  const result = await actor.db.from("traffic_predictions").insert({ road_segment_id: parsed.data.road_segment_id, horizon_hours: parsed.data.horizon_hours, forecast_volume: forecast[0], history_count: history.length, method: "simple_moving_average", generated_by: actor.id }).select().single();
  if (result.error) return fail("Unable to save prediction", 500);
  const lastTime = new Date(history[history.length - 1].time).getTime();
  return ok({ prediction: result.data, window, history: history.slice(-Math.max(window, 24)), forecast: forecast.map((volume, i) => ({ time: new Date(lastTime + (i + 1) * 3600000).toISOString(), volume })) }, 201);
}
