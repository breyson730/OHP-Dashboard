-- Run in Supabase SQL editor. Service-role access only; never expose the key.
create table if not exists public.ohp_applications (
 discord_id text primary key,
 discord_name text not null,
 answers jsonb not null,
 status text not null default 'Pending Review',
 created_at timestamptz not null default now()
);
alter table public.ohp_applications enable row level security;
revoke all on public.ohp_applications from anon, authenticated;
