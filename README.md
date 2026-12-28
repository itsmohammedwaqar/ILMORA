# ILMORA

ILMORA is a frontend prototype for an academic management platform. It includes a simulated login, a two-worlds dashboard (Actual Work / Academics), semester, course type, subject and component management, syllabus units/topics, academic tasks, assessments with target-SGPA suggested-vs-actual marks intelligence, faculty/PYQ resources, performance/grading, key events with next-work suggestion, a What Really Matters attributes page, Ctrl+K search, and a design system showcase.

**Live:** https://ilmora-iota.vercel.app Authentication is simulated and not secure; do not enter real account credentials. Academic information is stored only in the current browser's local storage and is not backed up or shared across devices.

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
