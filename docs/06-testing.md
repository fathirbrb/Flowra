# Testing and evaluation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` from the repository root. Automated Vitest cases cover invalid traffic values and sources, threshold ordering, classification, simulation rush-hour behavior, moving-average calculations, recommendation rules, role permissions, and observation route authorization/validation/write behavior with a mocked database client.

In the development workspace, type checking, linting, 12 Vitest tests and the webpack production build exited 0. The default Turbopack build could not bind a local CSS worker port in this environment, so `pnpm build` uses the bundled webpack option. Test output must be used as the source of truth; do not infer a successful database integration from mocked route tests.

Local HTTP smoke checks without Supabase credentials returned `200` for `/` and `/login`, `307` from `/dashboard` to `/login`, and `503` with a setup error from `/api/public-data`. Visual browser inspection was unavailable in this environment.

## Supabase integration checklist

With a disposable Supabase project, apply the migration, seed data and create admin/operator users. Verify:

1. Anonymous users can call `public_traffic_daily` and read active segments, but cannot SELECT raw observations, profiles, predictions, recommendations, or audit logs.
2. Operators can create/update observations and review recommendations but cannot delete observations or change settings, segments or roles.
3. Admins can perform administrative operations. The audit table records sensitive changes.
4. Filters, pagination and CSV reflect database rows; synthetic records stay labeled.
5. Login, refresh, logout and direct navigation to protected URLs behave correctly.
6. Responsive navigation and map work on mobile and desktop. Verify externally served OSM tiles are available in the intended environment.

No live Supabase project or credentials are included in this repository, so the checklist requires deployment-specific execution.
