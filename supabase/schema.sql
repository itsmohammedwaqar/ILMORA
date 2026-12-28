-- ILMORA Supabase schema v1 — run once in Supabase SQL Editor (project zgqsmpykknveeokwatrp)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.profiles enable row level security;
alter table public.user_data enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own user_data" on public.user_data;
create policy "own user_data" on public.user_data
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private storage bucket for resource files; objects live under <user_id>/...
insert into storage.buckets (id, name, public)
values ('resources', 'resources', false)
on conflict (id) do nothing;

drop policy if exists "own resource read" on storage.objects;
create policy "own resource read" on storage.objects
  for select using (bucket_id = 'resources' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own resource write" on storage.objects;
create policy "own resource write" on storage.objects
  for insert with check (bucket_id = 'resources' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own resource update" on storage.objects;
create policy "own resource update" on storage.objects
  for update using (bucket_id = 'resources' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own resource delete" on storage.objects;
create policy "own resource delete" on storage.objects
  for delete using (bucket_id = 'resources' and (storage.foldername(name))[1] = auth.uid()::text);
