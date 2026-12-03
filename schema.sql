-- Run this entire script in Supabase Dashboard > SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  allergens text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null,
  allergens_checked text[] not null default '{}',
  matches jsonb not null default '[]'::jsonb,
  status text not null check (status in ('MATCH','CLEAR','UNCERTAIN')),
  extracted_text text not null default '',
  ocr_confidence numeric,
  created_at timestamptz not null default now()
);

create index if not exists scans_user_created_idx
  on public.scans(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.scans enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users can view own scans" on public.scans;
create policy "Users can view own scans" on public.scans
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own scans" on public.scans;
create policy "Users can insert own scans" on public.scans
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete own scans" on public.scans;
create policy "Users can delete own scans" on public.scans
  for delete to authenticated using (auth.uid() = user_id);

-- Automatically create an empty profile when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, allergens)
  values (new.id, new.email, '{}')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
