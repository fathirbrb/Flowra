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

`supabase/migrations/0001_initial.sql` creates typed roles, sources and statuses, normalized entities, foreign keys, indexes, check constraints, RLS, change audit triggers, and an aggregate-only public RPC. `0002_api_grants.sql` adds explicit table privileges for the Supabase API roles; RLS still restricts individual rows. The `profiles` table has no public insertion path; bootstrap the first admin manually as documented in README. Road segment coordinates in seed data are illustrative. `supabase/seed.sql` adds only synthetic observations, explicitly marked `simulation`.

The public RPC groups published records by local date and segment, returning counts and average speed. Raw observations require an authenticated staff role. The service role key is optional and restricted to server-side admin account creation.
