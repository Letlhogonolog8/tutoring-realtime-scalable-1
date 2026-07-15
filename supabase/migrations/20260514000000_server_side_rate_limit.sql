-- Server-side rate limiting table and RPC
-- Prevents abuse of booking and contact endpoints regardless of client state

create table if not exists public.rate_limit_log (
  id          uuid primary key default gen_random_uuid(),
  key         text not null,
  user_id     uuid references auth.users(id) on delete cascade,
  ip_hash     text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_rate_limit_log_key_created
  on public.rate_limit_log (key, created_at);

create index if not exists idx_rate_limit_log_user_key
  on public.rate_limit_log (user_id, key, created_at);

alter table public.rate_limit_log enable row level security;

create policy "rate_limit_insert_own" on public.rate_limit_log
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "rate_limit_insert_anon" on public.rate_limit_log
  for insert to anon
  with check (user_id is null);

-- Admins can read all rate limit logs for auditing
create policy "rate_limit_admin_read" on public.rate_limit_log
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'super_admin')
    )
  );

-- -----------------------------------------------------------------------
-- RPC: check_and_set_rate_limit
-- Returns TRUE if the action is allowed (under limit), FALSE if blocked.
-- Atomically records the attempt and checks the window in one call.
-- -----------------------------------------------------------------------
create or replace function public.check_and_set_rate_limit(
  p_key            text,
  p_max_requests   int     default 3,
  p_window_seconds int     default 60
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
  v_window_start timestamptz;
begin
  v_window_start := now() - (p_window_seconds || ' seconds')::interval;

  -- Count recent attempts within window for this key + caller
  select count(*)
  into v_count
  from public.rate_limit_log
  where key = p_key
    and created_at >= v_window_start
    and (
      (auth.uid() is not null and user_id = auth.uid())
      or (auth.uid() is null and user_id is null)
    );

  if v_count >= p_max_requests then
    return false;
  end if;

  -- Record this attempt
  insert into public.rate_limit_log (key, user_id)
  values (p_key, auth.uid());

  return true;
end;
$$;

-- -----------------------------------------------------------------------
-- Cleanup job: purge entries older than 24 hours to keep the table lean.
-- Schedule with pg_cron: select cron.schedule('rate-limit-cleanup', '0 * * * *', $$delete from public.rate_limit_log where created_at < now() - interval '24 hours'$$);
-- -----------------------------------------------------------------------
create or replace function public.cleanup_rate_limit_log()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rate_limit_log
  where created_at < now() - interval '24 hours';
$$;

grant execute on function public.check_and_set_rate_limit(text, int, int) to authenticated, anon;
grant execute on function public.cleanup_rate_limit_log() to service_role;
