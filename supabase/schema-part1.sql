-- ict-app schema (تطبيق ٣ إعدادي) — يعيش في مشروع Supabase مشترك، كل الجداول ببادئة ict_
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ict_groups(
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.ict_students(
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  group_id uuid references public.ict_groups(id) on delete set null,
  code text not null unique,
  pass_hash text,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);

create table if not exists public.ict_results(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.ict_students(id) on delete cascade,
  lesson_id text not null,
  score numeric not null default 0,
  total numeric not null default 0,
  correct int not null default 0,
  wrong int not null default 0,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ict_results_student_idx on public.ict_results(student_id);

create table if not exists public.ict_teacher(
  id int primary key default 1,
  phone text,
  pass_hash text,
  setup_hash text,
  setup_used boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint ict_teacher_single check (id = 1)
);

create table if not exists public.ict_sessions(
  token_hash text primary key,
  role text not null check (role in ('teacher','student')),
  student_id uuid references public.ict_students(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.ict_groups enable row level security;
alter table public.ict_students enable row level security;
alter table public.ict_results enable row level security;
alter table public.ict_teacher enable row level security;
alter table public.ict_sessions enable row level security;
revoke all on public.ict_groups, public.ict_students, public.ict_results, public.ict_teacher, public.ict_sessions from anon, authenticated;

-- helpers
create or replace function public.ict_sha(t text) returns text
language sql immutable as $$ select encode(extensions.digest(t,'sha256'),'hex') $$;

create or replace function public.ict_rand(n int) returns text
language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random()*32)::int, 1), '')
  from generate_series(1, n)
$$;

create or replace function public.ict_student_from_token(p_token text) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v uuid;
begin
  if p_token is null or length(p_token) < 10 then raise exception 'انتهت الجلسة، سجّل دخول تاني'; end if;
  select student_id into v from public.ict_sessions
   where token_hash = public.ict_sha(p_token) and role = 'student' and expires_at > now();
  if v is null then raise exception 'انتهت الجلسة، سجّل دخول تاني'; end if;
  return v;
end $$;

create or replace function public.ict_teacher_from_token(p_token text) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare n int;
begin
  if p_token is null or length(p_token) < 10 then raise exception 'انتهت جلسة المدرس'; end if;
  select count(*) into n from public.ict_sessions
   where token_hash = public.ict_sha(p_token) and role = 'teacher' and expires_at > now();
  if n = 0 then raise exception 'انتهت جلسة المدرس'; end if;
end $$;

create or replace function public.ict_new_session(p_role text, p_student uuid default null) returns text
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare t text;
begin
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.ict_sessions(token_hash, role, student_id, expires_at)
  values (public.ict_sha(t), p_role, p_student, now() + interval '180 days');
  return t;
end $$;
