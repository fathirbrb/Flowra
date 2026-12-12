-- Optional synthetic demonstration data. Never represents observed reality.
insert into public.road_segments(name, description, latitude, longitude, geometry_verified) values
('Koridor MBK Barat (ilustratif)', 'Titik ilustratif, belum diverifikasi di lapangan.', -5.3831, 105.2567, false),
('Koridor MBK Timur (ilustratif)', 'Titik ilustratif, belum diverifikasi di lapangan.', -5.3824, 105.2592, false),
('Akses Flyover MBK (ilustratif)', 'Titik ilustratif, belum diverifikasi di lapangan.', -5.3817, 105.2579, false)
on conflict (name) do nothing;

insert into public.traffic_observations(road_segment_id, observed_at, vehicle_count, average_speed_kmh, duration_minutes, source, status, remarks, is_published)
select s.id, date_trunc('hour', now()) - (g.n || ' hours')::interval,
  case when extract(hour from (now() - (g.n || ' hours')::interval) at time zone 'Asia/Jakarta') in (7,8,16,17,18) then 135 else 48 end + (g.n % 19),
  case when extract(hour from (now() - (g.n || ' hours')::interval) at time zone 'Asia/Jakarta') in (7,8,16,17,18) then 18 else 45 end,
  15, 'simulation',
  case when extract(hour from (now() - (g.n || ' hours')::interval) at time zone 'Asia/Jakarta') in (7,8,16,17,18) then 'heavy'::public.traffic_status else 'smooth'::public.traffic_status end,
  'Seed sintetis untuk demonstrasi; bukan observasi lapangan.', true
from public.road_segments s cross join generate_series(0, 47) as g(n)
where not exists (select 1 from public.traffic_observations limit 1);
