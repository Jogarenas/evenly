# Evenly

A calmer workspace for student group projects. This frontend foundation includes a dashboard, groups, assignment intake, a task board, meeting notes, allocation, contributions, check-ins, settings, and a sign-in preview.

**Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui patterns with Radix primitives, and Lucide icons. PostgreSQL, Supabase, and Vercel are planned for later phases.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The root redirects to `/dashboard`; `/login` shows the sign-in preview. No environment variables are required.

## Development

The foundation lives on `feature/ui-foundation`. After review and merge, use separate feature branches. Feature routes are in `src/app/(workspace)/groups/[id]`, shared components in `src/components`, entity interfaces in `src/types`, and sample data in `src/mocks/data.ts`. Prefer Server Components and keep feature-specific changes in their own directories.

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

## Status

Static UI prototype with linked navigation, accessible dialogs, editable preview fields, and board search/filtering. All records are mock data for the week of November 23, 2026; the dashboard greeting date uses Eastern Time. Nothing persists. Authentication, AI, uploads, exports, notifications, task updates, and drag-and-drop are not connected. Action dialogs identify preview-only controls. No backend, credentials, or database setup is included.
