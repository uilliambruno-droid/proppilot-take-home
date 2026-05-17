# PropPilot Take-Home

Mini multi-tenant inbox for real estate agencies.

Tech stack:
- Vite + React + TypeScript
- Tailwind CSS
- Supabase (Auth, Postgres, RLS, Realtime)

Starter note:
- Project scaffold started from `npm create vite@latest . -- --template react-ts`.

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

## Realtime + Initial Fetch (Duplicate Avoidance)

Approach in inbox:
- Perform initial fetch sorted by `created_at`.
- Subscribe to `postgres_changes` for `contacts`.
- On realtime `INSERT`, merge by `id` (ignore if already exists).
- On realtime `UPDATE`, replace matching row by `id`.

This prevents duplicate rows when fetch and realtime events overlap.

## What Was Left Out (and Why)

To keep scope focused and within take-home time:
- No pagination.
- No full-text search or filters.
- No agency/admin management UI.
- No form anti-spam/captcha.
- No end-to-end test suite.

These were intentionally excluded to prioritize core requirements:
auth, RLS isolation, public lead capture, and realtime inbox updates.

## AI Usage

Where AI helped:
- Fast scaffolding and implementation of route structure.
- RLS strategy review and SQL iteration.
- UI iteration and TypeScript/runtime fixes.

Where AI caused friction:
- Suggested imports that were valid in TypeScript type space but failed at runtime.
- Some Supabase/PowerShell edge cases required manual corrections and verification.

## Demo Accounts

- `user1@alpha.local` / `user1` (Alpha Imoveis)
- `user2@bravo.local` / `user2` (Bravo Realty)

These accounts are mapped to different agencies and used to verify tenant isolation.
