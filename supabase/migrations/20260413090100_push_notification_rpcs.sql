-- =============================================================================
-- Push Notification RPCs
-- get_admin_push_tokens      : any authenticated user → fetch all admin tokens
--                              (used by clients to notify admins after booking/contact)
-- get_user_push_tokens_for_admin : admin-only → fetch a user's tokens
--                              (used by admin UI to notify users on status change)
-- =============================================================================

-- Admin push-token reader (callable by any authenticated user)
create or replace function public.get_admin_push_tokens()
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_ids uuid[];
  v_tokens    text[];
begin
  select array_agg(id) into v_admin_ids
  from public.profiles
  where role in ('admin', 'super_admin');

  if v_admin_ids is null or cardinality(v_admin_ids) = 0 then
    return array[]::text[];
  end if;

  select array_agg(pt.token) into v_tokens
  from public.push_tokens pt
  where pt.user_id = any(v_admin_ids);

  return coalesce(v_tokens, array[]::text[]);
end;
$$;

grant execute on function public.get_admin_push_tokens() to authenticated;

-- User push-token reader (admin-only; respects booking_updates preference)
create or replace function public.get_user_push_tokens_for_admin(p_user_id uuid)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pref_on boolean;
  v_tokens  text[];
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select booking_updates into v_pref_on
  from public.notification_preferences
  where user_id = p_user_id;

  -- if the row exists and the user explicitly opted out, respect it
  if found and not coalesce(v_pref_on, true) then
    return array[]::text[];
  end if;

  select array_agg(token) into v_tokens
  from public.push_tokens
  where user_id = p_user_id;

  return coalesce(v_tokens, array[]::text[]);
end;
$$;

grant execute on function public.get_user_push_tokens_for_admin(uuid) to authenticated;
