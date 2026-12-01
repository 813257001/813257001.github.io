-- Thoughtly V3 age-assurance scaffold
-- Run once in the Supabase SQL Editor. No ID images, selfies, DOBs or biometric data are stored.

create table if not exists public.age_assurance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started','pending','demo_verified','verified','rejected')),
  age_band text check (age_band in ('under_13','13_17','18_plus')),
  method text check (method in ('document','selfie')),
  is_demo boolean not null default false,
  policy_version text not null default 'thoughtly-age-v1',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint age_assurance_demo_consistency check (not is_demo or status = 'demo_verified')
);

alter table public.age_assurance enable row level security;
grant select on public.age_assurance to authenticated;
drop policy if exists "Users can view their own age assurance status" on public.age_assurance;
create policy "Users can view their own age assurance status"
on public.age_assurance for select to authenticated
using (auth.uid() = user_id);

-- Intentionally no authenticated INSERT/UPDATE/DELETE policies. Only the trusted
-- Edge Function (service role) may write verification outcomes.
create index if not exists age_assurance_user_status_idx
on public.age_assurance(user_id, status);
