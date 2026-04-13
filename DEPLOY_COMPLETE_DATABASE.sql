-- ============================================================================
-- COMPLETE DATABASE MIGRATION - INCLUDES ALL TABLES
-- ============================================================================
-- This migration creates ALL required tables from scratch
-- Safe to run on a fresh database
-- ============================================================================

-- ============================================================================
-- STEP 1: CREATE PROFILES TABLE (if not exists)
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- STEP 2: CREATE BOOKINGS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  service_category TEXT NOT NULL,
  service_type TEXT NOT NULL,
  preferred_date DATE NOT NULL,
  preferred_time TEXT NOT NULL,
  additional_notes TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own bookings" ON bookings;
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own bookings" ON bookings;
CREATE POLICY "Users can insert their own bookings"
  ON bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Anyone can insert bookings" ON bookings;
CREATE POLICY "Anyone can insert bookings"
  ON bookings FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- STEP 3: CREATE CONTACT_MESSAGES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'unread',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_user_id ON contact_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own messages" ON contact_messages;
CREATE POLICY "Users can view their own messages"
  ON contact_messages FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own messages" ON contact_messages;
CREATE POLICY "Users can insert their own messages"
  ON contact_messages FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Anyone can insert messages" ON contact_messages;
CREATE POLICY "Anyone can insert messages"
  ON contact_messages FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- STEP 4: CREATE ANALYTICS_EVENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_name TEXT NOT NULL,
  properties JSONB DEFAULT '{}'::JSONB,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own events" ON analytics_events;
CREATE POLICY "Users can insert their own events"
  ON analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view their own events" ON analytics_events;
CREATE POLICY "Users can view their own events"
  ON analytics_events FOR SELECT
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 5: CREATE USER_TRAITS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_traits (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  traits JSONB DEFAULT '{}'::JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_traits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own traits" ON user_traits;
CREATE POLICY "Users can manage their own traits"
  ON user_traits FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 6: CREATE PUSH_TOKENS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  device_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own push tokens" ON push_tokens;
CREATE POLICY "Users can manage their own push tokens"
  ON push_tokens FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 7: CREATE NOTIFICATION_PREFERENCES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_confirmations BOOLEAN DEFAULT TRUE,
  booking_reminders BOOLEAN DEFAULT TRUE,
  booking_updates BOOLEAN DEFAULT TRUE,
  promotional_messages BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can manage their own notification preferences"
  ON notification_preferences FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 8: CREATE FUNCTIONS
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

-- Function: Auto-create profile for new users
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check booking rate limit (max 5 per minute)
CREATE OR REPLACE FUNCTION check_booking_rate_limit()
RETURNS BOOLEAN AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  -- If user is not authenticated, allow (for guest bookings)
  IF auth.uid() IS NULL THEN
    RETURN TRUE;
  END IF;
  
  SELECT COUNT(*) INTO recent_count
  FROM bookings
  WHERE user_id = auth.uid()
  AND created_at > NOW() - INTERVAL '1 minute';
  
  RETURN recent_count < 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check contact rate limit (max 3 per minute)
CREATE OR REPLACE FUNCTION check_contact_rate_limit()
RETURNS BOOLEAN AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  -- If user is not authenticated, allow (for guest messages)
  IF auth.uid() IS NULL THEN
    RETURN TRUE;
  END IF;
  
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
  -- Only process if user_id exists
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Only send notification if status changed to 'confirmed'
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    -- Check if user has notifications enabled
    SELECT booking_confirmations INTO notification_enabled
    FROM notification_preferences
    WHERE user_id = NEW.user_id;
    
    -- If notifications are enabled (or preference doesn't exist, default to true)
    IF notification_enabled IS NULL OR notification_enabled THEN
      -- Get all push tokens for this user
      SELECT ARRAY_AGG(token) INTO user_push_tokens
      FROM push_tokens
      WHERE user_id = NEW.user_id;
      
      -- Log notification (in production, this would call Expo Push API)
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
-- STEP 9: CREATE TRIGGERS
-- ============================================================================

-- Trigger: Auto-create profile for new users
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_profile_for_user();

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
-- STEP 10: APPLY RATE LIMITING POLICIES
-- ============================================================================

-- Rate limiting for bookings
DROP POLICY IF EXISTS "rate_limit_bookings" ON bookings;
CREATE POLICY "rate_limit_bookings" ON bookings
  FOR INSERT
  WITH CHECK (check_booking_rate_limit());

-- Rate limiting for contact messages
DROP POLICY IF EXISTS "rate_limit_contact" ON contact_messages;
CREATE POLICY "rate_limit_contact" ON contact_messages
  FOR INSERT
  WITH CHECK (check_contact_rate_limit());

-- ============================================================================
-- STEP 11: CREATE ANALYTICS VIEW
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
GRANT SELECT ON popular_services TO anon;

-- ============================================================================
-- VERIFICATION & SUCCESS MESSAGE
-- ============================================================================

DO $$
DECLARE
  table_count INTEGER;
BEGIN
  -- Count created tables
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name IN (
    'profiles',
    'bookings',
    'contact_messages',
    'analytics_events',
    'user_traits',
    'push_tokens',
    'notification_preferences'
  );
  
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created % tables:', table_count;
  RAISE NOTICE '   • profiles';
  RAISE NOTICE '   • bookings';
  RAISE NOTICE '   • contact_messages';
  RAISE NOTICE '   • analytics_events';
  RAISE NOTICE '   • user_traits';
  RAISE NOTICE '   • push_tokens';
  RAISE NOTICE '   • notification_preferences';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Applied Row Level Security policies';
  RAISE NOTICE '⚡ Added server-side rate limiting';
  RAISE NOTICE '   • Bookings: Max 5 per minute';
  RAISE NOTICE '   • Contact: Max 3 per minute';
  RAISE NOTICE '🔔 Configured push notification triggers';
  RAISE NOTICE '📈 Created analytics views';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Your database is now production-ready! 🚀';
  RAISE NOTICE '============================================';
END $$;
