# Project scope

Flowra is an academic Smart Mobility prototype for traffic observations near the MBK flyover in Bandar Lampung. It is not an official government system. All seeded records and initial segment geometries are illustrative and visibly labeled. No live CCTV or official traffic feed is assumed.

The MVP covers authenticated traffic data management, browser-driven simulation, descriptive and moving-average analytics, human-reviewed rule recommendations, a public aggregate dashboard and CSV export. Its users are admin, operator, and public. The browser-driven simulator operates only while its control page stays open.

Out of scope: automated signal control, computer vision, unverified CCTV streams, validated prediction accuracy, and claims of legal compliance.

## Iterative plan

1. Foundation: Next.js, Supabase SSR authentication, RLS schema, responsive shell.
2. Monitoring: observations CRUD, filters/export, map, synthetic simulation.
3. Analytics: database charts, moving average, explainable rules, review state.
4. Finalization: public aggregates, CCTV unavailable state, tests, security review, deployment instructions.

Each iteration is checked with type checking, linting, and focused tests. An actual Supabase project is required for end-to-end database verification.
