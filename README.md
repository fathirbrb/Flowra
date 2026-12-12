# Flowra

Flowra is an academic Smart Mobility prototype for traffic observations near Flyover Mall Boemi Kedaton (MBK), Bandar Lampung. It is **not** an official government service. Seed observations are synthetic and initial map points are illustrative.

## Stack

Next.js App Router, strict TypeScript, Tailwind CSS, local shadcn-style UI components with a `components.json` registry configuration, Lucide, Recharts, React Leaflet, Zod, Supabase Auth and PostgreSQL with RLS. Deployment target: Vercel + Supabase. No Docker or local PostgreSQL is required.

The project was scaffolded with Node 24.15.0 and pnpm 12.28.0. Next.js requires Node 20.9 or newer according to its [installation guide](https://nextjs.org/docs/app/getting-started/installation).

## Setup

1. Create a Supabase project. In its SQL Editor, run the files in `supabase/migrations/` in numeric order as the project owner. If you already ran `0001_initial.sql`, run `0002_api_grants.sql` next; it fixes API table permissions on projects without automatic grants.
2. Optionally run `supabase/seed.sql`. Every seeded observation uses `source = simulation`; road coordinates are marked unverified.
3. Create an Auth user in the Supabase dashboard. Copy its UUID, then bootstrap the first admin in SQL Editor:

   ```sql
   insert into public.profiles(id, display_name, role)
   values ('AUTH_USER_UUID', 'Administrator', 'admin');
   ```

4. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Supabase project. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` name also works. Set `SUPABASE_SERVICE_ROLE_KEY` only if admins should invite new staff; it must remain server-only. Configure Supabase Auth email delivery for invitations.
5. Run:

   ```bash
   pnpm install
   pnpm dev
   ```

Open `http://localhost:3000`. The public dashboard uses aggregate data. Staff log in at `/login`. Without credentials, the app renders a clear setup state, but database-backed workflows cannot run.

## Commands

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Implemented workflows

- Public aggregate dashboard and date/segment filtered CSV; no public raw observation access.
- Staff login/logout with Supabase cookie sessions and server role checks.
- Admin/operator observations CRUD, validation, filters, pages and CSV. Deletion is admin-only.
- Interactive OpenStreetMap point map with status colors, time filter and segment details. Initial points are illustrative.
- Browser-driven low/moderate/high simulator with configurable interval and explicit synthetic source.
- Descriptive dashboard and charts from up to 5,000 stored records in a selected window.
- Moving-average hourly volume forecast with history count, horizon and insufficient-data handling.
- Rule-based recommendations with pending/approved/rejected review and audit timestamps.
- Admin user invitations/roles, road segment management, threshold settings.
- CCTV integration unavailable state until an authorized source is verified.

## Limitations

An actual Supabase project is required to verify live auth, RLS and database CRUD. The repository contains SQL and route tests but does not bundle a database. The simulator runs while the monitoring page is open; Vercel does not run a background worker for it. The `SUPABASE_SERVICE_ROLE_KEY` is optional, and without it admin invitations are disabled. No official CCTV source, road geometry, or prediction accuracy has been verified. CSV exports are capped at 5,000 rows; public aggregate queries are limited to a one-year date range. Database migrations and seed data are run manually through Supabase SQL Editor.

## Documentation

See `docs/01-project-scope.md` through `docs/08-deployment.md` for scope, requirements, architecture, schema, iterations, tests, security and deployment.
