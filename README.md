# PropPilot Take-Home

Mini multi-tenant inbox for real estate agencies.

Tech stack:
- Vite + React + TypeScript
- Tailwind CSS
- Supabase (Auth, Postgres, RLS, Realtime)

Starter note:
- Project scaffold started from `npm create vite@latest . -- --template react-ts`.

Database setup:
- The full SQL used for the Supabase project is versioned in `supabase/schema.sql`.
- It includes tables, enum, indexes, RLS policies, grants, realtime publication setup, and the public RPC used by the form.

## Local Run

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables in `.env.local`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

2.1. In Supabase, run `supabase/schema.sql` in the SQL Editor.

2.2. Create the two demo users in Authentication > Users, then run the commented profile-linking insert at the bottom of `supabase/schema.sql` with the real user UUIDs.

3. Start dev server:

```bash
npm run dev
```

4. Open:

```text
http://localhost:5173
```

Routes:
- `/login` for agents
- `/inbox` for agency contacts
- `/c/:agencySlug` for public lead capture

## What Was Implemented

Core requirements delivered:
- Public contact form at `/c/:agencySlug` with name, email and message.
- Agent login with Supabase email/password.
- Inbox at `/inbox` scoped to the authenticated agency.
- Contact status workflow: change status, then explicit save.
- Realtime inbox updates when new contacts are submitted.
- Multi-tenant isolation with SQL RLS.

UI and interaction details:
- Home page with quick links to both public forms and demo credentials.
- Login page includes a back button and clear error handling.
- Inbox shows contact cards, status badges, and per-contact status editing.
- Status saving feedback: Saving and Saved states.

## Data Model

Tables:
- `agencies` with `id`, `slug`, `name`, `created_at`.
- `profiles` with `user_id` (auth user) and `agency_id`.
- `contacts` with `agency_id`, contact info, `status` enum, and `created_at`.

Status enum:
- `new`
- `contacted`
- `discarded`

Supporting indexes:
- `(agency_id, created_at desc)` for inbox ordering.
- `(agency_id, status)` for common status-based queries.

SQL source of truth:
- `supabase/schema.sql` is the canonical setup file for the database layer.
- It documents the exact schema and security model used by the project.

## RLS Design (Two Audiences)

There are two audiences interacting with the same `contacts` table:

1. Public anonymous visitors:
- They never insert directly into `contacts`.
- They submit via SQL RPC function `create_contact_by_slug`.
- The function resolves `agency_slug` to `agency_id` and inserts safely.

2. Authenticated agents:
- Auth uses Supabase email/password.
- `profiles` maps `auth.users.id` to an `agency_id`.
- RLS policy on `contacts` allows `SELECT`/`UPDATE` only when
  `contacts.agency_id = profiles.agency_id` for `auth.uid()`.

Why this split:
- Keeps public writes controlled.
- Guarantees tenant isolation in SQL (not just in app code).

Additional hardening choices:
- `contacts` direct writes are not open to anonymous users.
- Agent updates rely on RLS checks tied to `profiles`.
- Public writes are constrained to a single RPC pathway.

## Realtime + Initial Fetch (Duplicate Avoidance)

Approach in inbox:
- Perform initial fetch sorted by `created_at`.
- Subscribe to `postgres_changes` for `contacts`.
- On realtime `INSERT`, merge by `id` (ignore if already exists).
- On realtime `UPDATE`, replace matching row by `id`.

This prevents duplicate rows when fetch and realtime events overlap.

Implementation behavior:
- Realtime INSERT checks whether the id already exists before prepending.
- Realtime UPDATE replaces the matching record in state by id.
- Realtime DELETE removes the record by id.

## What Was Left Out (and Why)

To keep scope focused and within take-home time:
- No pagination.
- No full-text search or filters.
- No agency/admin management UI.
- No form anti-spam/captcha.
- No end-to-end test suite.

These were intentionally excluded to prioritize core requirements:
auth, RLS isolation, public lead capture, and realtime inbox updates.

## Technical Notes and Tradeoffs

- Public form page does not depend on reading `agencies` directly before submit.
  This keeps the page robust even if agency read policies change.
- Contact creation is validated by RPC execution; invalid slugs return clear errors.
- Session bootstrap in inbox uses Supabase session retrieval before querying data.
- Realtime subscription lifecycle is cleaned up on unmount to avoid stale listeners.

## AI Usage

Where AI helped:
- Fast scaffolding and implementation of route structure.
- RLS strategy review and SQL iteration.
- UI iteration and TypeScript/runtime fixes.

Where AI caused friction:
- Suggested imports that were valid in TypeScript type space but failed at runtime.
- Some Supabase/PowerShell edge cases required manual corrections and verification.

## Manual Test Checklist

1. Open `/c/alpha-imoveis`, submit a contact.
2. Open `/c/bravo-realty`, submit a contact.
3. Sign in as `user1@alpha.local` and verify only Alpha contacts are visible.
4. Sign in as `user2@bravo.local` and verify only Bravo contacts are visible.
5. In inbox, click Change status, select a new status, click Save.
6. Confirm Saving and Saved feedback appears.
7. Confirm status persists after refresh.
8. Keep inbox open and submit a new public contact; verify realtime appearance.

## Demo Accounts

- `user1@alpha.local` / `user1` (Alpha Imoveis)
- `user2@bravo.local` / `user2` (Bravo Realty)

These accounts are mapped to different agencies and used to verify tenant isolation.

## Deployment

Target:
- Vercel (recommended for fastest setup)

Required environment variables on the host:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Build settings:
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
