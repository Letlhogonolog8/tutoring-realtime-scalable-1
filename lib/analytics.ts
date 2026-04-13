// Analytics utility for tracking user behavior
// Choose one of the following implementations based on your preference

// Option 1: PostHog (Recommended - Open Source, Privacy-Friendly)
// Install: npm install posthog-react-native
/*
import PostHog from 'posthog-react-native'

const posthog = new PostHog(
  'YOUR_POSTHOG_API_KEY',
  { host: 'https://app.posthog.com' }
)

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  posthog.capture(eventName, properties)
}

export function identifyUser(userId: string, traits?: Record<string, any>) {
  posthog.identify(userId, traits)
}

export function trackScreen(screenName: string) {
  posthog.screen(screenName)
}
*/

// Option 2: Mixpanel (Powerful Event Tracking)
// Install: npm install mixpanel-react-native
/*
import { Mixpanel } from 'mixpanel-react-native'

const mixpanel = new Mixpanel('YOUR_MIXPANEL_TOKEN')
await mixpanel.init()

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  mixpanel.track(eventName, properties)
}

export function identifyUser(userId: string, traits?: Record<string, any>) {
  mixpanel.identify(userId)
  if (traits) mixpanel.getPeople().set(traits)
}

export function trackScreen(screenName: string) {
  mixpanel.track('Screen View', { screen: screenName })
}
*/

// Option 3: Simple Supabase-based Analytics (No external dependencies)
import { supabase } from './supabase';

export async function trackEvent(eventName: string, properties?: Record<string, any>) {
  try {
    await supabase.from('analytics_events').insert({
      event_name: eventName,
      properties: properties || {},
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Analytics error:', error);
  }
}

export async function identifyUser(userId: string, traits?: Record<string, any>) {
  try {
    await supabase.from('user_traits').upsert({
      user_id: userId,
      traits: traits || {},
      updated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Analytics error:', error);
  }
}

export async function trackScreen(screenName: string) {
  await trackEvent('screen_view', { screen: screenName });
}

// Common events to track
export const AnalyticsEvents = {
  // Booking events
  BOOKING_STARTED: 'booking_started',
  BOOKING_STEP_COMPLETED: 'booking_step_completed',
  BOOKING_COMPLETED: 'booking_completed',
  BOOKING_ABANDONED: 'booking_abandoned',
  
  // Contact events
  CONTACT_FORM_OPENED: 'contact_form_opened',
  CONTACT_MESSAGE_SENT: 'contact_message_sent',
  
  // Service events
  SERVICE_VIEWED: 'service_viewed',
  SERVICE_CATEGORY_SELECTED: 'service_category_selected',
  
  // Auth events
  SIGN_UP_STARTED: 'sign_up_started',
  SIGN_UP_COMPLETED: 'sign_up_completed',
  SIGN_IN_COMPLETED: 'sign_in_completed',
  SIGN_OUT: 'sign_out',
  
  // Navigation events
  SCREEN_VIEW: 'screen_view',
  
  // Chat events
  CHAT_OPENED: 'chat_opened',
  CHAT_MESSAGE_SENT: 'chat_message_sent',
};

/* 
USAGE EXAMPLES:

1. Track booking flow:
   import { trackEvent, AnalyticsEvents } from './_lib/analytics';
   
   // When user starts booking
   trackEvent(AnalyticsEvents.BOOKING_STARTED, {
     service_category: selectedCategory
   });
   
   // When user completes a step
   trackEvent(AnalyticsEvents.BOOKING_STEP_COMPLETED, {
     step: 2,
     service: selectedService
   });
   
   // When booking is completed
   trackEvent(AnalyticsEvents.BOOKING_COMPLETED, {
     service: selectedService,
     date: selectedDate,
     time: selectedTime
   });

2. Track service popularity:
   trackEvent(AnalyticsEvents.SERVICE_VIEWED, {
     service_name: service.title,
     service_category: service.category,
     price: service.price
   });

3. Track user authentication:
   trackEvent(AnalyticsEvents.SIGN_UP_COMPLETED, {
     method: 'email'
   });
   identifyUser(user.id, {
     email: user.email,
     full_name: profile.full_name
   });

4. Track screen views:
   useEffect(() => {
     trackScreen('Booking Screen');
   }, []);

SUPABASE TABLE SCHEMA (if using Option 3):

-- Analytics Events Table
create table analytics_events (
  id uuid default uuid_generate_v4() primary key,
  event_name text not null,
  properties jsonb default '{}'::jsonb,
  timestamp timestamptz default now(),
  user_id uuid references auth.users(id),
  created_at timestamptz default now()
);

-- User Traits Table
create table user_traits (
  user_id uuid references auth.users(id) primary key,
  traits jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- Indexes for better query performance
create index idx_analytics_events_name on analytics_events(event_name);
create index idx_analytics_events_timestamp on analytics_events(timestamp);
create index idx_analytics_events_user_id on analytics_events(user_id);
*/
