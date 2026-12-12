# Security and privacy

## Data handling

The app stores staff Auth identities (managed by Supabase), a profile display name and role, traffic observations, recommendations, and limited audit metadata. It does not ask for license plates, faces, CCTV recordings or citizen identities. Public access is limited to published **daily aggregates** via `public_traffic_daily`; user IDs, remarks and raw observations are excluded.

Supabase Auth verifies the user on server requests. Public signup creates an unapproved operator profile; an approved admin must grant access. Server routes enforce approval and roles and validate input with Zod. PostgreSQL RLS repeats access control for the user-scoped database client. The optional service role key is read only in the server account-invitation handler after admin authorization. Audit triggers record actor, table, row, operation and time; only admins read logs. CSV output escapes formula-leading values.

## Threats and mitigations

| Threat | Current mitigation | Remaining work |
| --- | --- | --- |
| Anonymous raw-data access | No anonymous raw observation policy; aggregate RPC only | Test RLS in a disposable Supabase project |
| Staff privilege escalation | Server role checks and RLS | Review policies before real deployment |
| Unreviewed public registration | New profiles are unapproved; RLS and server checks require approval | Test signup and approval against a real Supabase project |
| Malformed or oversized inputs | Zod schemas and DB checks | Add request-rate limits before public production use |
| Leaked service key | Server-only environment variable | Rotate secrets and review Vercel access periodically |
| Misleading synthetic or map data | Source column, visible simulation labels, geometry flag | Validate actual road geometry and field methods |
| Stale public forecasts | Baseline explanation and no accuracy claim | Evaluate against held-out field data |

## Indonesian privacy context

The project's data-minimization, purpose-limitation, accuracy, access-control and accountability choices are informed by Indonesia's [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi](https://jdih.dpr.go.id/setjen/detail-dokumen/tipe/uu/id/1814). This document is an engineering note, not a formal legal assessment or claim of full compliance. Before real-world deployment, assess lawful basis, notices, retention, deletion requests, incident procedures and any third-party processing arrangements with qualified reviewers.
