# Database design

```mermaid
erDiagram
  auth_users ||--|| profiles : owns
  road_segments ||--o{ traffic_observations : has
  profiles ||--o{ traffic_observations : creates
  road_segments ||--o{ traffic_predictions : forecasts
  traffic_observations ||--o{ traffic_recommendations : triggers
  profiles ||--o{ traffic_recommendations : reviews
```

`supabase/migrations/0001_initial.sql` creates typed roles, sources and statuses, normalized entities, foreign keys, indexes, check constraints, RLS, change audit triggers, and an aggregate-only public RPC. `0002_api_grants.sql` adds explicit table privileges for the Supabase API roles; RLS still restricts individual rows. `0003_self_registration.sql` creates profiles on Auth signup with `role = operator` and `approved = false`. The project owner promotes the first admin as documented in README; later approvals use admin-only user management. Road segment coordinates in seed data are illustrative. `supabase/seed.sql` adds only synthetic observations, explicitly marked `simulation`.

The public RPC groups published records by local date and segment, returning counts and average speed. Raw observations require an approved authenticated staff role. The service role key is optional and restricted to server-side admin account creation. The historical 2018 research table is static reference data and is never inserted into `traffic_observations`.
