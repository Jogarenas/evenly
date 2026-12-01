# Evenly

A workspace for student group projects, with assignment breakdowns, meeting action items, and task-owner recommendations that students review before applying.

**Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, Radix/shadcn patterns, Supabase/PostgreSQL, Vercel AI SDK and AI Gateway, and Lucide icons.

## Local setup

Use Node.js 22.16+ and Docker Desktop for local Supabase.

```sh
npm ci
npm run db:start
cp .env.example .env.local
```

Fill in the local Supabase URL, anon key, and server-only service-role key from Supabase's local status. Add `AI_GATEWAY_API_KEY` and set `AI_GATEWAY_MODEL` to a structured-output model ID from the current AI Gateway catalog. Keep `.env.local` private.

```sh
npm run db:migrate
npm run dev
```

Open http://localhost:3000. Local seed users include `alex@evenly.test`, `jamie@evenly.test`, `sam@evenly.test`, and `taylor@evenly.test`. Magic links arrive in local Mailpit at http://127.0.0.1:54324. The seed includes a shared Campus Commons group, member skills, and unassigned tasks. On a fresh local environment, `db:start` applies the migrations and seed; `npm run db:reset` can recreate local development data when needed.

## Temporary guest access

Click **Evenly** in the bottom-right footer of `/login` to create or reopen a private, saved guest workspace. `/preview` offers the same entry. Guest sessions open the full application at `/dashboard`, including saved tasks/comments, groups/invites, assignment intake, meeting review, allocation, check-ins, profile settings, and contribution exports. AI calls use the real configured provider, quotas, and cache.

Each new guest gets separate project records and demo teammates. Entry creates a server-managed account and session cookie without sending an email or requiring an email sign-in step. Keep this browser’s cookies to return; signing out or clearing cookies loses access to that guest account. Records remain in Supabase, including the append-only contribution history. Signed-out requests to workspace pages and APIs remain protected by authentication and membership checks.

This is temporary development access. Set `GUEST_PREVIEW_ENABLED=false` to close entry and guest access to the application. Remove the login footer control, `/preview`, `src/app/auth/guest-actions.ts`, `src/components/auth/guest-entry.tsx`, `src/lib/guest`, and the guest-specific shell/proxy handling when onboarding is ready; separately plan retention of existing guest accounts and contribution records. Entry has a small per-process creation throttle; use deployment-level rate limiting before offering live guest AI publicly at scale.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
npm run db:types
```

Database tests and type regeneration require running local Supabase. Unit and route tests use provider fixtures; they do not spend AI credits.

## Development

The four feature branches are `feature/llm-foundation`, `feature/assignment-intake`, `feature/meeting-action-items`, and `feature/ai-task-suggestions`. Shared generation lives in `src/lib/ai`; each feature owns its routes, components, validation, and migrations. Provider calls belong exclusively in the shared server module.

## Status

Implemented: authenticated saved-workspace reads; server-controlled AI quotas and expiring response caching; paste/text-PDF intake with editable task and milestone review; meeting notes with unclear-owner and duplicate review; and skills/availability-based allocation with stale-state protection. Confirmations are transactional and idempotent. PDFs are limited to 4 MiB and 20 pages; OCR is not included.

Group creation/invites, task creation/editing/status changes and comments, weekly check-ins, profile/preference updates, and CSV/print-to-PDF contribution exports are saved actions. Task status controls support board movement; drag-and-drop and automated notification delivery are still in development. Planning uses Eastern Time and Monday; calendar preferences are saved for future personalization. Live database and AI flow verification requires the local environment above; automated tests use fixtures.
