-- JobHunt schema: shared catalog + per-user data, protected by row level security.

-- ============ enums ============
create type topic_side as enum ('technical', 'prep', 'habit');
create type priority_level as enum ('high', 'medium', 'low');
create type task_type as enum ('learn', 'exercise', 'mock_video', 'personal');
create type difficulty_level as enum ('easy', 'medium', 'hard');
create type role_weight as enum ('essential', 'important', 'nice');
create type topic_status as enum ('not_started', 'in_progress', 'closed');
create type self_rating as enum ('strong', 'medium', 'weak', 'unknown');
create type task_result as enum ('alone', 'hint', 'no');
create type goal_status as enum ('open', 'closed');

-- ============ shared catalog ============
create table public.domains (
  id smallint generated always as identity primary key,
  name_he text not null unique,
  name_en text,
  sort_order int not null default 0
);

create table public.roles (
  id smallint generated always as identity primary key,
  name_he text not null unique,
  name_en text,
  family text,
  description text,
  keywords text[] not null default '{}',
  sort_order int not null default 0
);

create table public.topics (
  id int generated always as identity primary key,
  slug text not null unique,
  domain_id smallint references public.domains (id),
  side topic_side not null default 'technical',
  name_he text not null,
  name_en text not null unique,
  why_it_matters text,
  keywords text[] not null default '{}',
  prerequisites int[] not null default '{}',
  default_priority priority_level not null default 'medium',
  all_roles boolean not null default false,
  sort_order int not null default 0
);

create table public.topic_roles (
  topic_id int not null references public.topics (id) on delete cascade,
  role_id smallint not null references public.roles (id) on delete cascade,
  weight role_weight not null default 'important',
  primary key (topic_id, role_id)
);

create table public.tasks (
  id int generated always as identity primary key,
  topic_id int not null references public.topics (id) on delete cascade,
  sort_order int not null,
  type task_type not null,
  difficulty difficulty_level not null,
  title_he text not null,
  url text,
  note_he text,
  languages text[] not null default '{}',
  est_minutes int,
  link_checked_at timestamptz,
  link_ok boolean,
  unique (topic_id, sort_order)
);
create index tasks_topic_idx on public.tasks (topic_id, sort_order);

create table public.topic_suggestions (
  id int generated always as identity primary key,
  term text not null unique,
  count int not null default 1,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- default minutes by type x difficulty, used when a task has no est_minutes
create or replace function public.default_minutes(t task_type, d difficulty_level)
returns int language sql immutable as $$
  select case t
    when 'learn'      then case d when 'easy' then 25 when 'medium' then 40 else 60 end
    when 'exercise'   then case d when 'easy' then 20 when 'medium' then 35 else 50 end
    when 'mock_video' then case d when 'easy' then 30 when 'medium' then 45 else 60 end
    else                   case d when 'easy' then 20 when 'medium' then 30 else 45 end
  end
$$;

-- ============ per user ============
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  degree text,
  study_year smallint,
  preferred_languages text[] not null default '{}',
  daily_minutes int not null default 60,
  onboarded boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id smallint not null references public.roles (id) on delete cascade,
  primary key (user_id, role_id)
);

create table public.user_topic_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id int not null references public.topics (id) on delete cascade,
  status topic_status not null default 'not_started',
  priority_override priority_level,
  self_rating self_rating,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);

create table public.user_task_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id int not null references public.tasks (id) on delete cascade,
  done boolean not null default false,
  result task_result,
  my_notes text,
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null,
  role_title text,
  role_id smallint references public.roles (id),
  job_description text,
  interview_date date,
  stage text,
  daily_minutes int,
  status goal_status not null default 'open',
  color text,
  created_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id);

create table public.goal_topics (
  goal_id uuid not null references public.goals (id) on delete cascade,
  topic_id int not null references public.topics (id) on delete cascade,
  weight role_weight not null default 'important',
  reason_quote text,
  accepted boolean not null default true,
  primary key (goal_id, topic_id)
);

create table public.interview_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  company_role text,
  kind text,
  stage text,
  asked text,
  went_well text,
  went_badly text,
  lessons text,
  result text,
  date date not null default current_date
);
create index interview_log_user_idx on public.interview_log (user_id);

create table public.interview_log_topics (
  log_id uuid not null references public.interview_log (id) on delete cascade,
  topic_id int not null references public.topics (id) on delete cascade,
  went_badly boolean not null default false,
  primary key (log_id, topic_id)
);

create table public.habit_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id int not null references public.topics (id) on delete cascade,
  log_id uuid references public.interview_log (id) on delete cascade,
  kept boolean not null,
  created_at timestamptz not null default now()
);
create index habit_checks_user_idx on public.habit_checks (user_id);

create table public.task_snoozes (
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id int not null references public.tasks (id) on delete cascade,
  until_day date not null,
  primary key (user_id, task_id)
);

-- ============ helpers ============
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.user_id = auth.uid()), false)
$$;

-- create a profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- users must not be able to make themselves admin
create or replace function public.protect_admin_flag()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.is_admin is distinct from old.is_admin and current_user = 'authenticated' then
    raise exception 'is_admin can only be changed by the database owner';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_admin
  before update on public.profiles
  for each row execute function public.protect_admin_flag();

-- ============ row level security ============
alter table public.domains enable row level security;
alter table public.roles enable row level security;
alter table public.topics enable row level security;
alter table public.topic_roles enable row level security;
alter table public.tasks enable row level security;
alter table public.topic_suggestions enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_topic_state enable row level security;
alter table public.user_task_progress enable row level security;
alter table public.goals enable row level security;
alter table public.goal_topics enable row level security;
alter table public.interview_log enable row level security;
alter table public.interview_log_topics enable row level security;
alter table public.habit_checks enable row level security;
alter table public.task_snoozes enable row level security;

-- catalog: anyone may read, admins may write
create policy "catalog read" on public.domains for select to anon, authenticated using (true);
create policy "catalog read" on public.roles for select to anon, authenticated using (true);
create policy "catalog read" on public.topics for select to anon, authenticated using (true);
create policy "catalog read" on public.topic_roles for select to anon, authenticated using (true);
create policy "catalog read" on public.tasks for select to anon, authenticated using (true);

create policy "admin write" on public.domains for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write" on public.roles for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write" on public.topics for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write" on public.topic_roles for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write" on public.tasks for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.topic_suggestions for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- personal tables: owner only
create policy "own profile read" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own rows" on public.user_roles for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.user_topic_state for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.user_task_progress for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.goals for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.interview_log for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.habit_checks for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.task_snoozes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own goal rows" on public.goal_topics for all to authenticated
  using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = (select auth.uid())))
  with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = (select auth.uid())));
create policy "own log rows" on public.interview_log_topics for all to authenticated
  using (exists (select 1 from public.interview_log l where l.id = log_id and l.user_id = (select auth.uid())))
  with check (exists (select 1 from public.interview_log l where l.id = log_id and l.user_id = (select auth.uid())));

-- indexes on foreign keys used by policies and joins
create index topic_roles_role_idx on public.topic_roles (role_id);
create index user_task_progress_task_idx on public.user_task_progress (task_id);
create index goal_topics_topic_idx on public.goal_topics (topic_id);
