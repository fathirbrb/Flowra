# Flowra

Flowra is an academic Smart Mobility prototype for traffic observations near Flyover Mall Boemi Kedaton (MBK), Bandar Lampung. It is **not** an official government service. Seed observations are synthetic and initial map points are illustrative.

## Stack

Next.js App Router, strict TypeScript, Tailwind CSS, local shadcn-style UI components with a `components.json` registry configuration, Lucide, Recharts, React Leaflet, Zod, Supabase Auth and PostgreSQL with RLS. Deployment target: Vercel + Supabase. No Docker or local PostgreSQL is required.

The project was scaffolded with Node 24.15.0 and pnpm 12.28.0. Next.js requires Node 20.9 or newer according to its [installation guide](https://nextjs.org/docs/app/getting-started/installation).

## Setup

1. Create a Supabase project. In its SQL Editor, run the files in `supabase/migrations/` in numeric order as the project owner. If you already ran `0001_initial.sql` and `0002_api_grants.sql`, apply `0003_self_registration.sql` next. The third migration creates unapproved operator profiles for new signups and older Auth users without a profile.
2. Optional demo only: run `supabase/seed.sql`. Every seeded observation uses `source = simulation`; road coordinates are marked unverified. For actual use, enter verified observations instead.
3. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Supabase project. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` name also works. Set `SUPABASE_SERVICE_ROLE_KEY` only if admins should invite new staff; it must remain server-only. Configure Supabase Auth email delivery and allowed redirect URLs for `http://localhost:3000/login` and the deployed site's `/login` URL.
4. Start the app with `pnpm install` and `pnpm dev`. Open `/signup` and create your account with an email address and a password you choose. The email is the login identifier. New accounts start as unapproved operators. Confirm the email if Supabase requires it. Then bootstrap the first admin in the SQL Editor by replacing the address below with the same signup email:

   ```sql
   update public.profiles
   set role = 'admin', approved = true
   where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
   ```

   Verify that exactly one row was updated. Never store a shared admin password in code, SQL, or Git. Once signed in as admin, use User management to approve registrations and promote other accounts.

Open `http://localhost:3000`. The public dashboard uses aggregate data. Staff register at `/signup` and log in at `/login`. Without a configured database, the app renders a clear setup state, but database-backed workflows cannot run.

## Commands

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Implemented workflows

- Public aggregate dashboard and date/segment filtered CSV; no public raw observation access.
- Staff registration, login/logout with Supabase cookie sessions and server role checks. Public registrations remain unapproved until an admin grants access.
- Admin/operator observations CRUD, validation, filters, pages and CSV. Deletion is admin-only.
- Authenticated `/dashboard` and `/map` use the same interactive OpenStreetMap point map, with date/time and segment filters, congestion colors, record details, and historical counts. Only admin-verified segment coordinates are plotted; seed coordinates remain unverified and are never presented as real road locations.
- Browser-driven low/moderate/high simulator with configurable interval and explicit synthetic source.
- Descriptive dashboard and charts from up to 5,000 stored records in a selected window.
- Moving-average hourly volume forecast with history count, horizon and insufficient-data handling.
- Rule-based recommendations with pending/approved/rejected review and audit timestamps.
- Admin user invitations/roles, road segment management, threshold settings.
- CCTV integration unavailable state until an authorized source is verified.

## Limitations

An actual Supabase project is required to verify live auth, RLS and database CRUD. The repository contains SQL and route tests but does not bundle a database. The simulator runs while the monitoring page is open; Vercel does not run a background worker for it. The `SUPABASE_SERVICE_ROLE_KEY` is optional, and without it admin invitations are disabled. No official CCTV source, road geometry, current measured traffic feed, or prediction accuracy has been verified. CSV exports are capped at 5,000 rows; public aggregate queries are limited to a one-year date range. Database migrations and seed data are run manually through Supabase SQL Editor. Supabase's hosted trial email service can restrict recipients and send rate, so production registration needs configured email delivery.

The map viewport is centered near Mall Boemi Kedaton using an [OpenStreetMap-derived mall location](https://mapcarta.com/W516996744); this center is not a road segment geometry. Admins can add a road segment point in Settings and mark it verified after checking the coordinate against a reliable source, which should be recorded in the description. The schema already has latitude, longitude, and `geometry_verified`, so no new migration is required. The map loads at most the newest 1,000 observations in a selected window and warns when more exist. Status comes from the stored observation and the configurable speed/vehicles-per-hour prototype rules in Settings; those rules are not scientifically validated and changes do not reclassify older rows. Simulation records are labeled synthetic throughout the map.

## Verified historical reference

The public pages show the 2018 survey values from [Novitasari, Martono, and Putra, *Jurnal Rekayasa Sipil dan Desain* (2019)](https://journal.eng.unila.ac.id/index.php/jrsdd/article/download/1145/pdf/2280#page=8), including the Mall Boemi Kedaton point: 1,858.1 morning, 2,310.6 midday, and 2,477.9 evening passenger car equivalents per hour in two directions. These are **historical research data** and are kept separate from Flowra's observation database. A [Polresta Bandar Lampung report](https://tribratanews-restabandarlampung.lampung.polri.go.id/detail-post/atasi-macet-satlantas-polresta-bandar-lampung-uji-coba-tutup-2-u-turn-di-flyover-mbk) documents a U-turn traffic trial on 1 October 2026, but provides no traffic counts. Neither source supports a current or live traffic number.

## Documentation

See `docs/01-project-scope.md` through `docs/08-deployment.md` for scope, requirements, architecture, schema, iterations, tests, security and deployment.
