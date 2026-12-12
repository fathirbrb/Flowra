-- Run in the Supabase SQL editor as the project owner.
create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'operator');
create type public.traffic_source as enum ('manual_observation', 'imported_dataset', 'simulation');
create type public.traffic_status as enum ('smooth', 'moderate', 'heavy');
create type public.review_status as enum ('pending', 'approved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 100),
  role public.app_role not null default 'operator',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.road_segments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 3 and 120),
  description text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  geometry_verified boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  moderate_speed_kmh numeric(6,2) not null default 40 check (moderate_speed_kmh > 0),
  heavy_speed_kmh numeric(6,2) not null default 20 check (heavy_speed_kmh > 0),
  moderate_vehicles_per_hour integer not null default 300 check (moderate_vehicles_per_hour > 0),
  heavy_vehicles_per_hour integer not null default 600 check (heavy_vehicles_per_hour > 0),
  forecast_window integer not null default 5 check (forecast_window between 2 and 50),
  updated_at timestamptz not null default now(),
  check (heavy_speed_kmh < moderate_speed_kmh),
  check (heavy_vehicles_per_hour > moderate_vehicles_per_hour)
);
insert into public.app_settings(id) values (1);

create table public.traffic_observations (
  id uuid primary key default gen_random_uuid(),
  road_segment_id uuid not null references public.road_segments(id) on delete restrict,
  observed_at timestamptz not null,
  vehicle_count integer not null check (vehicle_count >= 0 and vehicle_count <= 100000),
  average_speed_kmh numeric(6,2) not null check (average_speed_kmh >= 0 and average_speed_kmh <= 200),
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  source public.traffic_source not null,
  status public.traffic_status not null,
  remarks text check (char_length(remarks) <= 500),
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index observations_segment_time on public.traffic_observations(road_segment_id, observed_at desc);
create index observations_time on public.traffic_observations(observed_at desc);
create index observations_source on public.traffic_observations(source);

-- Derive classification at the database boundary too, including direct REST writes.
create or replace function public.enforce_observation_rules() returns trigger language plpgsql set search_path = '' as $$
declare rules public.app_settings%rowtype; hourly_rate numeric;
begin
  select * into rules from public.app_settings where id = 1;
  if TG_OP = 'UPDATE' then new.created_by := old.created_by; end if;
  hourly_rate := new.vehicle_count * 60.0 / nullif(new.duration_minutes, 0);
  if new.average_speed_kmh < rules.heavy_speed_kmh or hourly_rate >= rules.heavy_vehicles_per_hour then new.status := 'heavy';
  elsif new.average_speed_kmh < rules.moderate_speed_kmh or hourly_rate >= rules.moderate_vehicles_per_hour then new.status := 'moderate';
  else new.status := 'smooth'; end if;
  return new;
end; $$;
create trigger observations_rules before insert or update on public.traffic_observations for each row execute function public.enforce_observation_rules();

create table public.traffic_predictions (
  id uuid primary key default gen_random_uuid(),
  road_segment_id uuid not null references public.road_segments(id) on delete cascade,
  generated_at timestamptz not null default now(),
  horizon_hours integer not null check (horizon_hours between 1 and 24),
  forecast_volume integer not null check (forecast_volume >= 0),
  history_count integer not null check (history_count >= 2),
  method text not null default 'simple_moving_average',
  generated_by uuid references public.profiles(id) on delete set null
);
create index predictions_segment_generated on public.traffic_predictions(road_segment_id, generated_at desc);

create table public.traffic_recommendations (
  id uuid primary key default gen_random_uuid(),
  observation_id uuid not null references public.traffic_observations(id) on delete cascade,
  title text not null,
  rationale text not null,
  action text not null,
  priority text not null check (priority in ('low', 'medium', 'high')),
  review_status public.review_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_notes text check (char_length(review_notes) <= 500),
  created_at timestamptz not null default now(),
  check ((review_status = 'pending' and reviewed_by is null and reviewed_at is null) or
         (review_status <> 'pending' and reviewed_by is not null and reviewed_at is not null))
);
create index recommendations_review on public.traffic_recommendations(review_status, created_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  table_name text not null,
  row_id text,
  operation text not null,
  occurred_at timestamptz not null default now()
);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger segments_updated before update on public.road_segments for each row execute function public.set_updated_at();
create trigger observations_updated before update on public.traffic_observations for each row execute function public.set_updated_at();
create trigger settings_updated before update on public.app_settings for each row execute function public.set_updated_at();

create or replace function public.log_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare changed_id text;
begin
  if TG_OP = 'DELETE' then changed_id := old.id::text;
  else changed_id := new.id::text; end if;
  insert into public.audit_logs(actor_id, table_name, row_id, operation)
  values ((select auth.uid()), TG_TABLE_NAME, changed_id, TG_OP);
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end; $$;
create trigger observations_audit after insert or update or delete on public.traffic_observations for each row execute function public.log_change();
create trigger segments_audit after insert or update or delete on public.road_segments for each row execute function public.log_change();
create trigger recommendations_audit after insert or update or delete on public.traffic_recommendations for each row execute function public.log_change();
create trigger profiles_audit after insert or update or delete on public.profiles for each row execute function public.log_change();
create trigger settings_audit after update on public.app_settings for each row execute function public.log_change();

-- Role helpers avoid recursive profile policies. The function owner bypasses RLS.
create or replace function public.has_role(required_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = required_role);
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'operator'));
$$;

alter table public.profiles enable row level security;
alter table public.road_segments enable row level security;
alter table public.app_settings enable row level security;
alter table public.traffic_observations enable row level security;
alter table public.traffic_predictions enable row level security;
alter table public.traffic_recommendations enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.has_role('admin')));
create policy profiles_admin_update on public.profiles for update to authenticated using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));
create policy segments_public_read on public.road_segments for select to anon, authenticated using (active = true or (select public.is_staff()));
create policy segments_admin_insert on public.road_segments for insert to authenticated with check ((select public.has_role('admin')));
create policy segments_admin_update on public.road_segments for update to authenticated using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));
create policy segments_admin_delete on public.road_segments for delete to authenticated using ((select public.has_role('admin')));
create policy settings_staff_read on public.app_settings for select to authenticated using ((select public.is_staff()));
create policy settings_admin_update on public.app_settings for update to authenticated using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));
create policy observations_staff_read on public.traffic_observations for select to authenticated using ((select public.is_staff()));
create policy observations_staff_insert on public.traffic_observations for insert to authenticated with check ((select public.is_staff()) and created_by = (select auth.uid()));
create policy observations_staff_update on public.traffic_observations for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy observations_admin_delete on public.traffic_observations for delete to authenticated using ((select public.has_role('admin')));
create policy predictions_staff_read on public.traffic_predictions for select to authenticated using ((select public.is_staff()));
create policy predictions_staff_insert on public.traffic_predictions for insert to authenticated with check ((select public.is_staff()) and generated_by = (select auth.uid())));
create policy recommendations_staff_read on public.traffic_recommendations for select to authenticated using ((select public.is_staff()));
create policy recommendations_staff_insert on public.traffic_recommendations for insert to authenticated with check ((select public.is_staff()) and review_status = 'pending');
create policy recommendations_staff_update on public.traffic_recommendations for update to authenticated
  using ((select public.is_staff()) and review_status = 'pending')
  with check ((select public.is_staff()) and review_status in ('approved', 'rejected') and reviewed_by = (select auth.uid()));
create policy audit_admin_read on public.audit_logs for select to authenticated using ((select public.has_role('admin')));

-- Staff may review a recommendation, but cannot rewrite its generated rationale via direct REST.
revoke update on public.traffic_recommendations from authenticated;
grant update (review_status, reviewed_by, reviewed_at, review_notes) on public.traffic_recommendations to authenticated;

-- Aggregate-only public API. SECURITY DEFINER must be owned by the migration owner.
create or replace function public.public_traffic_daily(from_date date default current_date - 30, to_date date default current_date)
returns table (day date, road_segment_id uuid, segment_name text, observation_count bigint,
  total_vehicles bigint, average_speed_kmh numeric, simulated_count bigint, heavy_count bigint, moderate_count bigint)
language sql stable security definer set search_path = '' as $$
  select (o.observed_at at time zone 'Asia/Jakarta')::date, s.id, s.name,
    count(*), sum(o.vehicle_count), round(avg(o.average_speed_kmh), 1),
    count(*) filter (where o.source = 'simulation'),
    count(*) filter (where o.status = 'heavy'),
    count(*) filter (where o.status = 'moderate')
  from public.traffic_observations o join public.road_segments s on s.id = o.road_segment_id
  where o.is_published and s.active and (o.observed_at at time zone 'Asia/Jakarta')::date between from_date and to_date
  group by 1, s.id, s.name;
$$;
revoke all on function public.public_traffic_daily(date,date) from public;
grant execute on function public.public_traffic_daily(date,date) to anon, authenticated;

-- Bootstrap first administrator manually after creating a user in Supabase Auth:
-- insert into public.profiles(id, display_name, role) values ('AUTH_USER_UUID', 'Administrator', 'admin');
