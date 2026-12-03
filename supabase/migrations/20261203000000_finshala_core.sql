-- Finshala core schema: account details, financial profile, AI run history.
-- Every table has Row Level Security; a user can only ever reach their own rows.

-- ── Account details (one row per auth user, created automatically at sign-up) ──
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  date_of_birth date,
  gender text,
  marital_status text,
  employment_type text,
  phone text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

-- Create the account row from the sign-up form's metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, date_of_birth, gender, marital_status, employment_type)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'date_of_birth', '')::date,
    nullif(new.raw_user_meta_data ->> 'gender', ''),
    nullif(new.raw_user_meta_data ->> 'marital_status', ''),
    nullif(new.raw_user_meta_data ->> 'employment_type', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Financial profile (the 8-step onboarding form) ──
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "user_profiles: read own" on public.user_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_profiles: insert own" on public.user_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_profiles: update own" on public.user_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_profiles: delete own" on public.user_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ── AI Shala run history ──
create table if not exists public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_runs_user_created_idx on public.ai_runs (user_id, created_at desc);

alter table public.ai_runs enable row level security;

create policy "ai_runs: read own" on public.ai_runs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ai_runs: insert own" on public.ai_runs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "ai_runs: delete own" on public.ai_runs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Keep updated_at honest
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists user_profiles_touch on public.user_profiles;
create trigger user_profiles_touch before update on public.user_profiles
  for each row execute function public.touch_updated_at();
