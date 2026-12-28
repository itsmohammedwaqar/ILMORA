# ILMORA

ILMORA is a frontend prototype for an academic management platform. It includes a simulated login, a two-worlds dashboard (Actual Work / Academics), semester, course type, subject and component management, syllabus units/topics, academic tasks, assessments with target-SGPA suggested-vs-actual marks intelligence, faculty/PYQ resources, performance/grading with the RVCE marks-distribution scheme, key events with next-work suggestion, a What Really Matters attributes page, Ctrl+K search, and a design system showcase.

**Live:** https://ilmora-iota.vercel.app Sign in with email/password or Google (Supabase Auth) to sync your workspace across devices; demo mode keeps data only in the current browser.

## RVCE marks scheme

Subjects carry an RVCE course kind (Theory 3cr, Theory+Lab 4cr, Theory-only 4cr e.g. Maths, 1-credit 50-mark, or Custom). Theory: internals raw 100 → 50 (best-2 of 3 CIEs accumulated /100 reduced to 40, best-2 of 3 quizzes = 20, EL project 40) + SEE 100 → 50. Theory+Lab adds lab 100 (internal 50 = 10 lab CIE + 20 record + 20 PBL; lab SEE 50 = PBL presentation, so PBL = 70 raw marks); theory 100 + lab 100 → 100 with configurable theory/lab weight (default 50/50). 1-credit courses total 50 marks. Assessments carry an RVCE component; older records are inferred from category/title. Suggested marks respect component caps and best-2 rules. Engine: `src/features/performance/utils/rvceScheme.ts`, tests: `npm run test:grading`.

## Technology

- React and TypeScript
- Vite
- Tailwind CSS
- React Router DOM
- Lucide React
- ESLint and Prettier

## Getting started

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

## Commands

| Command           | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the local development server       |
| `npm run build`   | Type-check and create a production build |
| `npm run lint`    | Run ESLint                               |
| `npm run preview` | Preview the production build locally     |
| `npm run format`  | Format project files with Prettier       |

## Source layout

Application code lives in `src/`:

- `app/` contains the app entry component, router, and app-level providers.
- `assets/` contains imported static assets.
- `components/` holds reusable UI, layout, and shared components.
- `features/` is organized by product area; feature code can be added as the product grows.
- `features/semesters/` manages semester records and the semester workspace.
- `features/course-types/` manages reusable, semester-scoped course type templates.
- `features/subjects/` manages semester-scoped subjects and their course type references.
- `hooks/`, `lib/`, `services/`, `types/`, and `utils/` hold shared frontend code by responsibility.
- `styles/` contains global styles and the Tailwind entry point.
- `main.tsx` mounts the application.

## Development conventions

- Keep feature-specific code inside its `src/features/<area>/` directory; share components only when multiple areas use them.
- Use TypeScript, function components, and named exports for reusable modules.
- Use the `@/` alias for imports from `src/`.
- Keep application-wide styles in `src/styles/globals.css` and prefer Tailwind utilities for component styling.
- Keep semester screens, reusable feature components, types, and local storage logic together in `src/features/semesters/`.
- Keep course type screens, reusable feature components, types, validation, and local storage logic together in `src/features/course-types/`.
- Keep subject screens, reusable feature components, types, validation, and local storage logic together in `src/features/subjects/`.
- Treat demo authentication and browser-only semester storage as prototype foundations, not secure or synced product services.
- Run `npm run lint` and `npm run build` before submitting changes.

## Supabase cloud sync

- Schema: run `supabase/schema.sql` once in the Supabase SQL Editor (tables `profiles`, `user_data` with row-level security, private `resources` storage bucket with per-user folder policies).
- Frontend env (see `.env.example`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable/anon key only — never the service-role key). Without them the app runs in local/demo mode and existing local data is untouched.
- Sync: each `ilmora.*.v1` localStorage key mirrors to one `user_data` row. Conflict rule is last-write-wins per key by `updated_at`. On first sign-in, existing local data migrates up if the cloud is empty. Resource file blobs remain in IndexedDB in v1; the `resources` bucket is ready for the next phase.
- Auth redirect URLs in Supabase must include the production origin (and localhost for dev) for Google OAuth and password-reset emails.

## Sentry error tracking

- Org `waqars-den`, project `ilmora` (React). Frontend env: `VITE_SENTRY_DSN` (see `.env.example`; set in Vercel Production). Without it Sentry stays off and local/demo mode is unaffected.
- Init lives in `src/lib/sentry.ts`: environment from Vite mode, `tracesSampleRate: 0.1`, no default PII. The app is wrapped in Sentry's `ErrorBoundary` with a branded reload fallback only when a DSN is present.
- Plan: free Developer plan (14-day Business trial to 11 Jan 2027, then free; no card on file).

## PostHog analytics

- Org/project `ILMORA` on PostHog US cloud (`https://us.i.posthog.com`), free plan, no card on file. Frontend env (see `.env.example`; set in Vercel Production): `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST`. Without a key analytics stays off and local/demo mode is unaffected.
- Init lives in `src/lib/analytics.ts`: autocapture + pageviews (including SPA route changes), `localStorage` persistence, respects Do Not Track, session recording disabled, and person profiles only for identified users. Custom events: `app_opened`, `target_sgpa_changed`, `matters_checkin_saved` via the `track()` helper (no-op when unconfigured).
