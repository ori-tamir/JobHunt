-- Address Supabase security advisor warnings.
alter function public.default_minutes(task_type, difficulty_level) set search_path = '';

-- The signup trigger must not be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- is_admin() is used by RLS policies for signed-in users only.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- http was only used once to load the seed files.
drop extension if exists http;
