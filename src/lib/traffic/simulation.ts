export function simulateObservation(at: Date, density: "low" | "moderate" | "high", random = Math.random) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(at));
  const rush = (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19);
  const base = density === "high" ? 145 : density === "moderate" ? 80 : 32;
  const count = Math.round(base * (rush ? 1.45 : 1) * (0.85 + random() * 0.3));
  const speed = density === "high" ? 15 : density === "moderate" ? 32 : 52;
  return { observed_at: at.toISOString(), vehicle_count: count, average_speed_kmh: Math.round(Math.max(5, speed - (rush ? 8 : 0) + (random() - 0.5) * 8)), duration_minutes: 15 };
}
