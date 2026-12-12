# Software requirements

## Roles and use cases

```mermaid
flowchart LR
  Public --> ViewAggregates
  Public --> DownloadPublicCSV
  Operator --> ManageObservations
  Operator --> RunSimulation
  Operator --> ViewAnalytics
  Operator --> ReviewRecommendations
  Admin --> ManageObservations
  Admin --> ReviewRecommendations
  Admin --> ManageSegments
  Admin --> ManageUsers
  Admin --> ChangeSettings
```

Authenticated routes and mutations require a verified Supabase user and profile role on the server. Public visitors access aggregate traffic only. Operators and admins can manage observations; admins alone manage users, segments, and thresholds. Invalid input receives a 400 response, unauthorized access 401/403, and database errors are not sent verbatim to browsers.

Observation fields: segment, timestamp, count, speed, duration, source, status and remarks. List supports filters and pages. CSV output escapes formulas. Recommendation review records reviewer and time. Missing history yields an explicit forecast unavailable state.
