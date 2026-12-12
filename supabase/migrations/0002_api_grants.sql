-- Apply after 0001_initial.sql. Safe to run again if the first migration is already in place.
-- PostgreSQL table grants and RLS policies both need to allow an API operation.
grant usage on schema public to anon, authenticated, service_role;

revoke all on table public.profiles from anon, authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

revoke all on table public.road_segments from anon, authenticated;
grant select on table public.road_segments to anon, authenticated;
grant insert, update, delete on table public.road_segments to authenticated;

revoke all on table public.app_settings from anon, authenticated;
grant select, update on table public.app_settings to authenticated;

revoke all on table public.traffic_observations from anon, authenticated;
grant select, insert, update, delete on table public.traffic_observations to authenticated;

revoke all on table public.traffic_predictions from anon, authenticated;
grant select, insert on table public.traffic_predictions to authenticated;

revoke all on table public.traffic_recommendations from anon, authenticated;
grant select, insert on table public.traffic_recommendations to authenticated;
grant update (review_status, reviewed_by, reviewed_at, review_notes)
  on table public.traffic_recommendations to authenticated;

revoke all on table public.audit_logs from anon, authenticated;
grant select on table public.audit_logs to authenticated;

grant usage on type public.app_role, public.traffic_source, public.traffic_status,
  public.review_status to authenticated;
