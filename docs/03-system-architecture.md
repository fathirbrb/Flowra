# System architecture

```mermaid
flowchart TB
  Browser[Next.js browser UI] --> Routes[Next.js route handlers]
  Browser --> Pages[Next.js server pages]
  Routes --> Auth[Supabase Auth]
  Pages --> Auth
  Routes --> PG[(Supabase PostgreSQL + RLS)]
  Pages --> PG
  Routes --> Rules[Classification / forecast / recommendation modules]
  Public[Public visitor] --> Aggregate[Aggregate RPC only]
  Aggregate --> PG
```

Next.js App Router renders public and protected pages. Route handlers validate all mutations with Zod, verify the current user with Supabase Auth, then query PostgreSQL using that user's session, so RLS remains effective. A server-only service role client is used solely for administrator account creation after server authorization. The public dashboard uses a narrow aggregate RPC; raw observation rows have no anonymous SELECT policy.

Charts calculate from queried observations. A browser timer requests simulation ticks while its page is open. Forecasting and recommendation logic are pure functions to keep assumptions inspectable. The map displays illustrative segment coordinates until verified geometry is supplied.
