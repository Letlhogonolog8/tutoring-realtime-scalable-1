-- ============================================================================
-- SIMPLIFIED MIGRATION - RUN THIS IF THE MAIN FILE HAS ISSUES
-- ============================================================================
-- This version breaks down the migration into smaller, safer steps
-- Run each section separately if needed
-- ============================================================================

-- ============================================================================
-- STEP 1: CREATE TABLES
-- ============================================================================

-- Table 1: Analytics Events
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_name TEXT NOT NULL,
  properties JSONB DEFAULT '{}'::JSONB,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID,
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 2: User Traits
CREATE TABLE IF NOT EXISTS user_traits (
  user_id UUID PRIMARY KEY,
  traits JSONB DEFAULT '{}'::JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 3: Push Tokens
CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  token TEXT NOT NULL UNIQUE,
  device_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 4: Notification Preferences
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY,
  booking_confirmations BOOLEAN DEFAULT TRUE,
  booking_reminders BOOLEAN DEFAULT TRUE,
  booking_updates BOOLEAN DEFAULT TRUE,
  promotional_messages BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- STEP 2: ADD FOREIGN KEY CONSTRAINTS
-- ============================================================================

-- Add foreign keys (if tables already exist, these will be skipped)
DO $$ 
BEGIN
  -- analytics_events foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'analytics_events_user_id_fkey'
  ) THEN
    ALTER TABLE analytics_events 
    ADD CONSTRAINT analytics_events_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;

  -- user_traits foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_traits_user_id_fkey'
  ) THEN
    ALTER TABLE user_traits 
    ADD CONSTRAINT user_traits_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  -- push_tokens foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'push_tokens_user_id_fkey'
  ) THEN
    ALTER TABLE push_tokens 
    ADD CONSTRAINT push_tokens_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  -- notification_preferences foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'notification_preferences_user_id_fkey'
  ) THEN
    ALTER TABLE notification_preferences 
    ADD CONSTRAINT notification_preferences_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- ============================================================================
-- STEP 3: CREATE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);

-- ============================================================================
-- STEP 4: ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_traits ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 5: CREATE RLS POLICIES
-- ============================================================================

-- Analytics Events Policies
DROP POLICY IF EXISTS "Users can insert their own events" ON analytics_events;
CREATE POLICY "Users can insert their own events"
  ON analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view their own events" ON analytics_events;
CREATE POLICY "Users can view their own events"
  ON analytics_events FOR SELECT
  USING (auth.uid() = user_id);

-- User Traits Policies
DROP POLICY IF EXISTS "Users can manage their own traits" ON user_traits;
CREATE POLICY "Users can manage their own traits"
  ON user_traits FOR ALL
  USING (auth.uid() = user_id);

-- Push Tokens Policies
DROP POLICY IF EXISTS "Users can manage their own push tokens" ON push_tokens;
CREATE POLICY "Users can manage their own push tokens"
  ON push_tokens FOR ALL
  USING (auth.uid() = user_id);

-- Notification Preferences Policies
DROP POLICY IF EXISTS "Users can manage their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can manage their own notification preferences"
  ON notification_preferences FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 6: CREATE FUNCTIONS
-- ============================================================================

-- Function: Auto-create notification preferences for new users
CREATE OR REPLACE FUNCTION create_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check booking rate limit
CREATE OR REPLACE FUNCTION check_booking_rate_limit()
RETURNS BOOLEAN AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO recent_count
  FROM bookings
  WHERE user_id = auth.uid()
  AND created_at > NOW() - INTERVAL '1 minute';
  
  RETURN recent_count < 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check contact rate limit
CREATE OR REPLACE FUNCTION check_contact_rate_limit()
RETURNS BOOLEAN AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO recent_count
  FROM contact_messages
  WHERE user_id = auth.uid()
  AND created_at > NOW() - INTERVAL '1 minute';
  
  RETURN recent_count < 3;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Notify booking status change
CREATE OR REPLACE FUNCTION notify_booking_status_change()
RETURNS TRIGGER AS $$
DECLARE
  user_push_tokens TEXT[];
  notification_enabled BOOLEAN;
BEGIN
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    SELECT booking_confirmations INTO notification_enabled
    FROM notification_preferences
    WHERE user_id = NEW.user_id;
    
    IF notification_enabled IS NULL OR notification_enabled THEN
      SELECT ARRAY_AGG(token) INTO user_push_tokens
      FROM push_tokens
      WHERE user_id = NEW.user_id;
      
      RAISE NOTICE 'Send notification to tokens: % for booking: %', user_push_tokens, NEW.id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get user booking stats
CREATE OR REPLACE FUNCTION get_user_booking_stats(target_user_id UUID)
RETURNS TABLE (
  total_bookings BIGINT,
  confirmed_bookings BIGINT,
  pending_bookings BIGINT,
  last_booking_date TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) AS total_bookings,
    COUNT(*) FILTER (WHERE status = 'confirmed') AS confirmed_bookings,
    COUNT(*) FILTER (WHERE status = 'pending') AS pending_bookings,
    MAX(created_at) AS last_booking_date
  FROM bookings
  WHERE user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 7: CREATE TRIGGERS
-- ============================================================================

-- Trigger: Auto-create notification preferences
DROP TRIGGER IF EXISTS on_auth_user_created_notification_prefs ON auth.users;
CREATE TRIGGER on_auth_user_created_notification_prefs
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_notification_preferences();

-- Trigger: Booking status change notifications
DROP TRIGGER IF EXISTS on_booking_status_change ON bookings;
CREATE TRIGGER on_booking_status_change
  AFTER INSERT OR UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION notify_booking_status_change();

-- ============================================================================
-- STEP 8: APPLY RATE LIMITING TO EXISTING TABLES
-- ============================================================================

-- Apply rate limiting to bookings
DROP POLICY IF EXISTS "rate_limit_bookings" ON bookings;
CREATE POLICY "rate_limit_bookings" ON bookings
  FOR INSERT
  WITH CHECK (check_booking_rate_limit());

-- Apply rate limiting to contact_messages
DROP POLICY IF EXISTS "rate_limit_contact" ON contact_messages;
CREATE POLICY "rate_limit_contact" ON contact_messages
  FOR INSERT
  WITH CHECK (check_contact_rate_limit());

-- ============================================================================
-- STEP 9: CREATE ANALYTICS VIEW
-- ============================================================================

CREATE OR REPLACE VIEW popular_services AS
SELECT 
  service_type,
  service_category,
  COUNT(*) AS booking_count,
  COUNT(DISTINCT user_id) AS unique_users,
  ROUND(AVG(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END)::NUMERIC, 2) AS confirmation_rate,
  MAX(created_at) AS last_booking_date
FROM bookings
GROUP BY service_type, service_category
ORDER BY booking_count DESC;

GRANT SELECT ON popular_services TO authenticated;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Migration completed successfully!';
  RAISE NOTICE '📊 Created 4 tables: analytics_events, user_traits, push_tokens, notification_preferences';
  RAISE NOTICE '🔒 Applied Row Level Security policies';
  RAISE NOTICE '⚡ Added server-side rate limiting';
  RAISE NOTICE '🔔 Configured push notification triggers';
  RAISE NOTICE '📈 Created analytics views';
  RAISE NOTICE '';
  RAISE NOTICE 'Run this query to verify:';
  RAISE NOTICE 'SELECT table_name FROM information_schema.tables WHERE table_schema = ''public'' AND table_name IN (''analytics_events'', ''user_traits'', ''push_tokens'', ''notification_preferences'');';
END $$;
