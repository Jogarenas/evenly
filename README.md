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

Group creation/invites, general task editing/drag-and-drop, check-in submission, notifications, and exports remain preview controls. Live database and AI flow verification requires the local environment above; automated tests cover feature behavior using fixtures.
