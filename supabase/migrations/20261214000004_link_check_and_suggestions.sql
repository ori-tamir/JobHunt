-- Weekly link check inside the database (pg_net + pg_cron), so no server secret is needed,
-- and topic suggestions from job descriptions.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ============ link check ============
create table public.link_check_requests (
  request_id bigint primary key,
  task_id int not null references public.tasks (id) on delete cascade,
  created_at timestamptz not null default now()
);
-- written only by the functions below; admins can see how many checks are pending
alter table public.link_check_requests enable row level security;
create policy "admin read" on public.link_check_requests for select to authenticated using ((select public.is_admin()));

-- Sends one GET per task link. YouTube is checked through its oEmbed endpoint,
-- which answers 404/401 for removed or private videos.
create or replace function public.start_link_check()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  req bigint;
  n int := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'admin only';
  end if;
  delete from public.link_check_requests where created_at < now() - interval '1 day';
  for r in select id, url from public.tasks where url ~* '^https?://' loop
    if r.url ~* '^https?://([a-z]+\.)?(youtube\.com|youtu\.be)/' then
      req := net.http_get(
        url := 'https://www.youtube.com/oembed',
        params := jsonb_build_object('url', r.url, 'format', 'json'),
        timeout_milliseconds := 20000
      );
    else
      req := net.http_get(
        url := r.url,
        headers := jsonb_build_object('User-Agent', 'Mozilla/5.0 (compatible; JobHuntLinkCheck/1.0)'),
        timeout_milliseconds := 20000
      );
    end if;
    insert into public.link_check_requests (request_id, task_id) values (req, r.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Reads the answers that arrived. 2xx/3xx is fine. 401/403/429 usually means the site
-- blocks bots, so it is not marked broken. A timeout leaves the previous state.
create or replace function public.collect_link_check()
returns int language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'admin only';
  end if;
  with done as (
    select q.request_id, q.task_id, resp.status_code, resp.timed_out, resp.error_msg
    from public.link_check_requests q
    join net._http_response resp on resp.id = q.request_id
  ), upd as (
    update public.tasks t
    set link_ok = case
          when d.status_code between 200 and 399 then true
          when d.status_code in (401, 403, 429) and t.url !~* '(youtube\.com|youtu\.be)' then true
          when d.status_code is not null then false
          else t.link_ok
        end,
        link_checked_at = case when d.status_code is not null then now() else t.link_checked_at end
    from done d
    where t.id = d.task_id
    returning t.id
  )
  delete from public.link_check_requests q using done d where q.request_id = d.request_id;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.start_link_check() from public, anon;
revoke all on function public.collect_link_check() from public, anon;
grant execute on function public.start_link_check() to authenticated;
grant execute on function public.collect_link_check() to authenticated;

-- Sunday 03:00 and 03:20 UTC
select cron.schedule('jobhunt-link-check-start', '0 3 * * 0', 'select public.start_link_check()');
select cron.schedule('jobhunt-link-check-collect', '20 3 * * 0', 'select public.collect_link_check()');

-- ============ topic suggestions ============
-- Any signed-in user can report terms from a job description that matched no topic.
-- Admins see and manage them; users can't read the table.
create or replace function public.suggest_terms(terms text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  insert into public.topic_suggestions as s (term)
  select distinct lower(trim(t))
  from unnest(terms[1:20]) as t
  where length(trim(t)) between 2 and 40
  on conflict (term) do update set count = s.count + 1;
end;
$$;
revoke all on function public.suggest_terms(text[]) from public, anon;
grant execute on function public.suggest_terms(text[]) to authenticated;
