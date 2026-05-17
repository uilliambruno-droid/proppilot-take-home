# Demo Accounts - PropPilot Take-Home

## Credentials

| Email | Password | Agency | Role |
|-------|----------|--------|------|
| user1@alpha.local | user1 | Alpha Imoveis | Agent with access to Alpha inbox |
| user2@bravo.local | user2 | Bravo Realty | Agent with access to Bravo inbox |

## What These Accounts Are For

This take-home is multi-tenant.
Each user belongs to one agency, and RLS ensures they can only view and update contacts from their own agency.

### User1 (Alpha Imoveis)

- Can sign in and access the inbox at /inbox.
- Can view only contacts created through /c/alpha-imoveis.
- Can update contact status (new, contacted, discarded).
- Receives realtime contact updates for Alpha.
- Cannot access Bravo contacts.

### User2 (Bravo Realty)

- Can sign in and access the inbox at /inbox.
- Can view only contacts created through /c/bravo-realty.
- Can update contact status (new, contacted, discarded).
- Receives realtime contact updates for Bravo.
- Cannot access Alpha contacts.

## Why Isolation Works

- Public users create contacts through the SQL RPC function create_contact_by_slug.
- The function resolves agency slug to agency id and inserts safely.
- Authenticated agents are mapped in profiles (user id -> agency id).
- RLS policies on contacts enforce tenant filtering in SQL.

Result:
- user1 sees Alpha data only.
- user2 sees Bravo data only.

## Quick Verification Flow

1. Submit one contact on /c/alpha-imoveis.
2. Submit one contact on /c/bravo-realty.
3. Sign in with user1@alpha.local and verify only Alpha contact appears.
4. Sign in with user2@bravo.local and verify only Bravo contact appears.
5. Change status and save; verify persistence and realtime updates.
