-- Analytics Events Table
-- Tracks all user events for business intelligence
create table if not exists analytics_events (
  id uuid default uuid_generate_v4() primary key,
  event_name text not null,
  properties jsonb default '{}'::jsonb,
  timestamp timestamptz default now(),
  user_id uuid references auth.users(id) on delete set null,
  session_id text,
  created_at timestamptz default now()
);

-- User Traits Table
-- Stores user characteristics for segmentation
create table if not exists user_traits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  traits jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- Push Notification Tokens Table
-- Stores Expo push tokens for sending notifications
create table if not exists push_tokens (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  token text not null unique,
  device_type text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Notification Preferences Table
-- User preferences for different notification types
create table if not exists notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  booking_confirmations boolean default true,
  booking_reminders boolean default true,
  booking_updates boolean default true,
  promotional_messages boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes for better query performance
create index if not exists idx_analytics_events_name on analytics_events(event_name);
create index if not exists idx_analytics_events_timestamp on analytics_events(timestamp);
create index if not exists idx_analytics_events_user_id on analytics_events(user_id);
create index if not exists idx_push_tokens_user_id on push_tokens(user_id);

-- Row Level Security (RLS) Policies

-- Analytics Events: Users can only insert their own events
alter table analytics_events enable row level security;

drop policy if exists "Users can insert their own events" on analytics_events;
create policy "Users can insert their own events"
  on analytics_events for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Users can view their own events" on analytics_events;
create policy "Users can view their own events"
  on analytics_events for select
  using (auth.uid() = user_id);

-- User Traits: Users can manage their own traits
alter table user_traits enable row level security;

drop policy if exists "Users can manage their own traits" on user_traits;
create policy "Users can manage their own traits"
  on user_traits for all
  using (auth.uid() = user_id);

-- Push Tokens: Users can manage their own tokens
alter table push_tokens enable row level security;

drop policy if exists "Users can manage their own push tokens" on push_tokens;
create policy "Users can manage their own push tokens"
  on push_tokens for all
  using (auth.uid() = user_id);

-- Notification Preferences: Users can manage their own preferences
alter table notification_preferences enable row level security;

drop policy if exists "Users can manage their own notification preferences" on notification_preferences;
create policy "Users can manage their own notification preferences"
  on notification_preferences for all
  using (auth.uid() = user_id);

-- Function to automatically create notification preferences for new users
create or replace function create_notification_preferences()
returns trigger as $$
begin
  insert into notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create notification preferences on user signup
drop trigger if exists on_auth_user_created_notification_prefs on auth.users;
create trigger on_auth_user_created_notification_prefs
  after insert on auth.users
  for each row execute procedure create_notification_preferences();

-- Function to send booking status change notifications
-- This would be called by a trigger on the bookings table
create or replace function notify_booking_status_change()
returns trigger as $$
declare
  user_push_tokens text[];
  notification_enabled boolean;
begin
  -- Only send notification if status changed to 'confirmed'
  if new.status = 'confirmed' and (old.status is null or old.status != 'confirmed') then
    -- Check if user has notifications enabled
    select booking_confirmations into notification_enabled
    from notification_preferences
    where user_id = new.user_id;
    
    if notification_enabled then
      -- Get all push tokens for this user
      select array_agg(token) into user_push_tokens
      from push_tokens
      where user_id = new.user_id;
      
      -- Here you would call your notification service
      -- For now, we'll just log it
      raise notice 'Send notification to tokens: % for booking: %', user_push_tokens, new.id;
    end if;
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- Trigger on bookings table (uncomment when ready to use)
-- create trigger on_booking_status_change
--   after update on bookings
--   for each row execute procedure notify_booking_status_change();

-- View for popular services analytics
drop view if exists popular_services;
create or replace view popular_services as
select 
  service_type,
  service_category,
  count(*) as booking_count,
  count(distinct user_id) as unique_users,
  avg(case when status = 'confirmed' then 1 else 0 end) as confirmation_rate
from bookings
group by service_type, service_category
order by booking_count desc;

-- Grant access to authenticated users
grant select on popular_services to authenticated;

-- Comments for documentation
comment on table analytics_events is 'Stores all user events for analytics and business intelligence';
comment on table user_traits is 'Stores user characteristics for segmentation and personalization';
comment on table push_tokens is 'Stores Expo push notification tokens for each user device';
comment on table notification_preferences is 'User preferences for different types of notifications';
comment on view popular_services is 'Analytics view showing most popular services by booking count';
