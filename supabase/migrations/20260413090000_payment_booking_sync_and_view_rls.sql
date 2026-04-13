-- Fix 1: admin_confirm_payment now syncs the linked booking to 'confirmed'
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
  v_booking_id uuid;
  v_updates jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select booking_id into v_booking_id
  from public.payments
  where id = p_payment_id;

  update public.payments
  set status        = 'confirmed',
      transaction_id = coalesce(p_transaction_id, transaction_id),
      confirmed_at  = now(),
      updated_at    = now()
  where id = p_payment_id;

  if v_booking_id is not null then
    update public.bookings
    set status     = 'confirmed',
        updated_at = now()
    where id         = v_booking_id
      and deleted_at is null
      and status     = 'pending';
  end if;

  v_updates := case
    when p_transaction_id is not null
      then jsonb_build_object('status', 'confirmed', 'transaction_id', p_transaction_id)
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

grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;

-- Fix 2: Protect admin-only views so non-admins get an empty result set
--        rather than a partial view of aggregated data.

drop view if exists public.admin_booking_stats;
create or replace view public.admin_booking_stats as
select
  count(*) as total_bookings,
  count(*) filter (where status = 'pending')   as pending_bookings,
  count(*) filter (where status = 'confirmed') as confirmed_bookings,
  count(*) filter (where status = 'completed') as completed_bookings,
  count(*) filter (where status = 'cancelled') as cancelled_bookings,
  count(distinct user_id) as unique_clients,
  count(*) filter (where created_at >= current_date - interval '7 days')  as bookings_last_7_days,
  count(*) filter (where created_at >= current_date - interval '30 days') as bookings_last_30_days
from public.bookings
where deleted_at is null
  and public.is_admin();

drop view if exists public.admin_revenue_stats;
create or replace view public.admin_revenue_stats as
select
  coalesce(sum(amount), 0)                                              as total_revenue,
  coalesce(sum(amount) filter (where status = 'pending'),    0)        as pending_revenue,
  coalesce(sum(amount) filter (where status = 'confirmed'),  0)        as confirmed_revenue,
  coalesce(sum(amount) filter (where status = 'completed'),  0)        as completed_revenue,
  coalesce(avg(amount), 0)                                              as average_payment,
  coalesce(sum(amount) filter (where created_at >= current_date - interval '7 days'),  0) as revenue_last_7_days,
  coalesce(sum(amount) filter (where created_at >= current_date - interval '30 days'), 0) as revenue_last_30_days
from public.payments
where public.is_admin();

drop view if exists public.admin_popular_services;
create or replace view public.admin_popular_services as
select
  service_type,
  service_category,
  count(*)                 as booking_count,
  count(distinct user_id)  as unique_clients,
  round(avg(case when status = 'confirmed' then 1 else 0 end)::numeric, 2) as confirmation_rate,
  max(created_at)          as last_booking_date
from public.bookings
where deleted_at is null
  and public.is_admin()
group by service_type, service_category
order by booking_count desc
limit 10;

drop view if exists public.admin_client_activity;
create or replace view public.admin_client_activity as
select
  p.id           as client_id,
  p.full_name,
  p.email,
  p.phone,
  p.created_at   as registered_at,
  count(distinct b.id)   as total_bookings,
  count(distinct pay.id) as total_payments,
  coalesce(sum(pay.amount), 0) as total_spent,
  max(b.created_at)   as last_booking_date,
  max(pay.created_at) as last_payment_date
from public.profiles p
left join public.bookings b   on p.id = b.user_id and b.deleted_at is null
left join public.payments pay on p.id = pay.user_id
where p.role = 'user'
  and public.is_admin()
group by p.id, p.full_name, p.email, p.phone, p.created_at
order by total_bookings desc;

drop view if exists public.admin_recent_activity;
create or replace view public.admin_recent_activity as
select
  'booking' as activity_type,
  b.id       as activity_id,
  b.user_id,
  p.full_name as user_name,
  p.email     as user_email,
  b.service_type as description,
  b.status,
  b.created_at
from public.bookings b
left join public.profiles p on b.user_id = p.id
where b.deleted_at is null
  and public.is_admin()
union all
select
  'payment' as activity_type,
  pay.id     as activity_id,
  pay.user_id,
  p.full_name as user_name,
  p.email     as user_email,
  'Payment: ' || pay.payment_reference as description,
  pay.status,
  pay.created_at
from public.payments pay
left join public.profiles p on pay.user_id = p.id
where public.is_admin()
union all
select
  'message' as activity_type,
  cm.id      as activity_id,
  cm.user_id,
  cm.full_name as user_name,
  cm.email     as user_email,
  cm.subject   as description,
  cm.status,
  cm.created_at
from public.contact_messages cm
where cm.deleted_at is null
  and public.is_admin()
order by created_at desc
limit 50;
