-- Priority 5: security cleanup

alter table public.bookings add column if not exists deleted_at timestamptz;
alter table public.contact_messages add column if not exists deleted_at timestamptz;

create or replace function public.log_admin_action(
  p_action text,
  p_resource_type text,
  p_resource_id uuid,
  p_old_values jsonb default null,
  p_new_values jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  insert into public.admin_audit_log (
    admin_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values
  )
  values (
    auth.uid(),
    p_action,
    p_resource_type,
    p_resource_id,
    p_old_values,
    p_new_values
  );
end;
$$;

create or replace function public.admin_update_booking_status(
  p_booking_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  update public.bookings
  set status = p_status,
      updated_at = now()
  where id = p_booking_id
    and deleted_at is null;

  perform public.log_admin_action(
    'update_booking_status',
    'booking',
    p_booking_id,
    null,
    jsonb_build_object('status', p_status)
  );
end;
$$;

create or replace function public.admin_archive_booking(
  p_booking_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  update public.bookings
  set status = case when status = 'completed' then status else 'cancelled' end,
      deleted_at = now(),
      updated_at = now()
  where id = p_booking_id
    and deleted_at is null;

  perform public.log_admin_action(
    'archive_booking',
    'booking',
    p_booking_id
  );
end;
$$;

create or replace function public.admin_mark_message_read(
  p_message_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  update public.contact_messages
  set status = 'read',
      updated_at = now()
  where id = p_message_id
    and deleted_at is null;

  perform public.log_admin_action(
    'mark_message_read',
    'message',
    p_message_id
  );
end;
$$;

create or replace function public.admin_archive_message(
  p_message_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  update public.contact_messages
  set status = 'archived',
      deleted_at = now(),
      updated_at = now()
  where id = p_message_id
    and deleted_at is null;

  perform public.log_admin_action(
    'archive_message',
    'message',
    p_message_id
  );
end;
$$;

create or replace function public.admin_confirm_payment(
  p_payment_id uuid,
  p_transaction_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updates jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  update public.payments
  set status = 'confirmed',
      transaction_id = coalesce(p_transaction_id, transaction_id),
      confirmed_at = now(),
      updated_at = now()
  where id = p_payment_id;

  v_updates := case
    when p_transaction_id is not null then jsonb_build_object('status', 'confirmed', 'transaction_id', p_transaction_id)
    else jsonb_build_object('status', 'confirmed')
  end;

  perform public.log_admin_action(
    'confirm_payment',
    'payment',
    p_payment_id,
    null,
    v_updates
  );
end;
$$;

grant execute on function public.admin_update_booking_status(uuid, text) to authenticated;
grant execute on function public.admin_archive_booking(uuid) to authenticated;
grant execute on function public.admin_mark_message_read(uuid) to authenticated;
grant execute on function public.admin_archive_message(uuid) to authenticated;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;

drop view if exists public.admin_booking_stats;
create or replace view public.admin_booking_stats as
select
  count(*) as total_bookings,
  count(*) filter (where status = 'pending') as pending_bookings,
  count(*) filter (where status = 'confirmed') as confirmed_bookings,
  count(*) filter (where status = 'completed') as completed_bookings,
  count(*) filter (where status = 'cancelled') as cancelled_bookings,
  count(distinct user_id) as unique_clients,
  count(*) filter (where created_at >= current_date - interval '7 days') as bookings_last_7_days,
  count(*) filter (where created_at >= current_date - interval '30 days') as bookings_last_30_days
from public.bookings
where deleted_at is null;

drop view if exists public.admin_popular_services;
create or replace view public.admin_popular_services as
select
  service_type,
  service_category,
  count(*) as booking_count,
  count(distinct user_id) as unique_clients,
  round(avg(case when status = 'confirmed' then 1 else 0 end)::numeric, 2) as confirmation_rate,
  max(created_at) as last_booking_date
from public.bookings
where deleted_at is null
group by service_type, service_category
order by booking_count desc
limit 10;

drop view if exists public.admin_client_activity;
create or replace view public.admin_client_activity as
select
  p.id as client_id,
  p.full_name,
  p.email,
  p.phone,
  p.created_at as registered_at,
  count(distinct b.id) as total_bookings,
  count(distinct pay.id) as total_payments,
  coalesce(sum(pay.amount), 0) as total_spent,
  max(b.created_at) as last_booking_date,
  max(pay.created_at) as last_payment_date
from public.profiles p
left join public.bookings b on p.id = b.user_id and b.deleted_at is null
left join public.payments pay on p.id = pay.user_id
where p.role = 'user'
group by p.id, p.full_name, p.email, p.phone, p.created_at
order by total_bookings desc;

drop view if exists public.admin_recent_activity;
create or replace view public.admin_recent_activity as
select
  'booking' as activity_type,
  b.id as activity_id,
  b.user_id,
  p.full_name as user_name,
  p.email as user_email,
  b.service_type as description,
  b.status,
  b.created_at
from public.bookings b
left join public.profiles p on b.user_id = p.id
where b.deleted_at is null
union all
select
  'payment' as activity_type,
  pay.id as activity_id,
  pay.user_id,
  p.full_name as user_name,
  p.email as user_email,
  'Payment: ' || pay.payment_reference as description,
  pay.status,
  pay.created_at
from public.payments pay
left join public.profiles p on pay.user_id = p.id
union all
select
  'message' as activity_type,
  cm.id as activity_id,
  cm.user_id,
  cm.full_name as user_name,
  cm.email as user_email,
  cm.subject as description,
  cm.status,
  cm.created_at
from public.contact_messages cm
where cm.deleted_at is null
order by created_at desc
limit 50;
