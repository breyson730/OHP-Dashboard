-- Run in Supabase SQL Editor. This schema is for the OHP roleplay dashboard.
create table if not exists public.ohp_members (
  id uuid primary key default gen_random_uuid(),
  discord_user_id text unique,
  discord_username text,
  roblox_username text not null unique,
  rank text not null default 'Trooper',
  division text not null default 'Patrol',
  callsign text,
  hire_date date,
  certifications text[] not null default '{}',
  awards text[] not null default '{}',
  status text not null default 'Active',
  updated_at timestamptz not null default now(),
  updated_by text
);
create table if not exists public.ohp_audit_log (
  id bigint generated always as identity primary key,
  member_id uuid references public.ohp_members(id) on delete set null,
  roblox_username text not null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  actor_discord_id text,
  actor_discord_username text,
  created_at timestamptz not null default now()
);
alter table public.ohp_members enable row level security;
alter table public.ohp_audit_log enable row level security;
-- No anon write policies. The API server uses the service-role key; keep it secret.
