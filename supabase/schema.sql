-- PropPilot Take-Home
-- Supabase schema, RLS policies, realtime setup, and public RPC.
-- Run this file in the Supabase SQL Editor on a new project.

create extension if not exists pgcrypto;

create type public.contact_status as enum ('new', 'contacted', 'discarded');

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now(),
  constraint agencies_slug_format check (slug ~ '^[a-z0-9-]+$')
);

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  agency_id uuid not null references public.agencies(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.contacts (
  id bigint generated always as identity primary key,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (position('@' in email) > 1),
  message text not null check (char_length(trim(message)) between 3 and 5000),
  status public.contact_status not null default 'new',
  created_at timestamptz not null default now()
);

create index contacts_agency_created_idx on public.contacts (agency_id, created_at desc);
create index contacts_agency_status_idx on public.contacts (agency_id, status);

insert into public.agencies (slug, name)
values
  ('alpha-imoveis', 'Alpha Imoveis'),
  ('bravo-realty', 'Bravo Realty');

alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.contacts force row level security;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (user_id = auth.uid());

create policy "contacts_select_own_agency"
on public.contacts
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.agency_id = contacts.agency_id
  )
);

create policy "contacts_update_own_agency"
on public.contacts
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.agency_id = contacts.agency_id
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.agency_id = contacts.agency_id
  )
);

revoke all on table public.contacts from anon, authenticated;
grant select on table public.contacts to authenticated;
grant update (status) on table public.contacts to authenticated;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

grant select on table public.agencies to anon, authenticated;

create or replace function public.create_contact_by_slug(
  p_agency_slug text,
  p_name text,
  p_email text,
  p_message text
)
returns public.contacts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_agency_id uuid;
  v_contact public.contacts;
begin
  select id into v_agency_id
  from public.agencies
  where slug = p_agency_slug;

  if v_agency_id is null then
    raise exception 'agency slug not found';
  end if;

  insert into public.contacts (agency_id, name, email, message)
  values (
    v_agency_id,
    trim(p_name),
    lower(trim(p_email)),
    trim(p_message)
  )
  returning * into v_contact;

  return v_contact;
end;
$$;

revoke all on function public.create_contact_by_slug(text, text, text, text) from public;
grant execute on function public.create_contact_by_slug(text, text, text, text) to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'contacts'
  ) then
    alter publication supabase_realtime add table public.contacts;
  end if;
end
$$;

-- After creating the demo users in Supabase Auth, link them to agencies here.
-- Replace the placeholder UUIDs with the real user ids from Authentication > Users.
--
-- insert into public.profiles (user_id, agency_id)
-- values
--   ('USER_1_UUID', (select id from public.agencies where slug = 'alpha-imoveis')),
--   ('USER_2_UUID', (select id from public.agencies where slug = 'bravo-realty'));