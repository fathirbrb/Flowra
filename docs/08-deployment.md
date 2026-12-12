# Deployment preparation

## Supabase

Create a project and apply the SQL files in `supabase/migrations/` in numeric order in SQL Editor. Optionally run `supabase/seed.sql` for a synthetic demo. Create the first Auth user in Supabase and insert its admin profile as described in README. Keep RLS enabled. Configure email delivery if staff invitations are used.

## Vercel

Import this repository as a Next.js project. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Add `SUPABASE_SERVICE_ROLE_KEY` only when invitations are required; restrict its access to trusted deployers. Build with `pnpm build`. Set the Supabase Auth redirect/site URL to the deployed origin. Use HTTPS. Verify public and protected pages after deployment.

## Operations

Back up the Supabase database, monitor application errors and Auth events, rotate secrets after exposure, and review audit logs. Review map coordinate provenance before enabling `geometry_verified`. Evaluate forecast error using held-out real observations before making operational decisions. Update dependencies deliberately, particularly the beta `@supabase/ssr` package. Keep synthetic data visibly distinguished in any demonstration or exported dataset.

Maintenance should add an automated migration workflow and RLS integration tests once a shared development Supabase project is available. No Docker, local PostgreSQL, CCTV stream or continuous background simulator is required for this prototype.
