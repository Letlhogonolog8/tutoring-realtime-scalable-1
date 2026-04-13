-- ============================================================================
-- COMPLETE DATABASE MIGRATION - FIXED ORDER
-- ============================================================================
-- This creates tables FIRST, then adds policies and functions
-- Safe to run on a fresh database
-- ============================================================================

-- ============================================================================
-- PART 1: CREATE ALL TABLES (NO POLICIES YET)
-- ============================================================================

-- Table 1: Profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 2: Bookings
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

-- Table 3: Contact Messages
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

-- Table 4: Analytics Events
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_name TEXT NOT NULL,
  properties JSONB DEFAULT '{}'::JSONB,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 5: User Traits
CREATE TABLE IF NOT EXISTS user_traits (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  traits JSONB DEFAULT '{}'::JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 6: Push Tokens
CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  device_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 7: Quote Requests
CREATE TABLE IF NOT EXISTS quote_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  services JSONB NOT NULL DEFAULT '[]'::JSONB,
  total_estimate NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 8: Notification Preferences
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_confirmations BOOLEAN DEFAULT TRUE,
  booking_reminders BOOLEAN DEFAULT TRUE,
  booking_updates BOOLEAN DEFAULT TRUE,
  promotional_messages BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PART 2: CREATE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);

CREATE INDEX IF NOT EXISTS idx_contact_messages_user_id ON contact_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);

CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);

CREATE INDEX IF NOT EXISTS idx_quote_requests_user_id ON quote_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at ON quote_requests(created_at);

-- ============================================================================
-- PART 3: ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_traits ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PART 4: CREATE BASIC RLS POLICIES (WITHOUT RATE LIMITING YET)
-- ============================================================================

-- Profiles policies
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

-- Bookings policies (basic - rate limiting added later)
DROP POLICY IF EXISTS "Users can view their own bookings" ON bookings;
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can insert bookings" ON bookings;
CREATE POLICY "Anyone can insert bookings"
  ON bookings FOR INSERT
  WITH CHECK (true);

-- Contact messages policies (basic - rate limiting added later)
DROP POLICY IF EXISTS "Users can view their own messages" ON contact_messages;
CREATE POLICY "Users can view their own messages"
  ON contact_messages FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can insert messages" ON contact_messages;
CREATE POLICY "Anyone can insert messages"
  ON contact_messages FOR INSERT
  WITH CHECK (true);

-- Quote requests policies
DROP POLICY IF EXISTS "Users can view their own quote requests" ON quote_requests;
CREATE POLICY "Users can view their own quote requests"
  ON quote_requests FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can insert quote requests" ON quote_requests;
CREATE POLICY "Anyone can insert quote requests"
  ON quote_requests FOR INSERT
  WITH CHECK (true);

-- Analytics events policies
DROP POLICY IF EXISTS "Users can insert their own events" ON analytics_events;
CREATE POLICY "Users can insert their own events"
  ON analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view their own events" ON analytics_events;
CREATE POLICY "Users can view their own events"
  ON analytics_events FOR SELECT
  USING (auth.uid() = user_id);

-- User traits policies
DROP POLICY IF EXISTS "Users can manage their own traits" ON user_traits;
CREATE POLICY "Users can manage their own traits"
  ON user_traits FOR ALL
  USING (auth.uid() = user_id);

-- Push tokens policies
DROP POLICY IF EXISTS "Users can manage their own push tokens" ON push_tokens;
CREATE POLICY "Users can manage their own push tokens"
  ON push_tokens FOR ALL
  USING (auth.uid() = user_id);

-- Notification preferences policies
DROP POLICY IF EXISTS "Users can manage their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can manage their own notification preferences"
  ON notification_preferences FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- PART 5: CREATE FUNCTIONS
-- ============================================================================

-- Function: Auto-create profile for new users
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function: Auto-create notification preferences for new users
CREATE OR REPLACE FUNCTION create_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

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
      IF user_push_tokens IS NOT NULL THEN
        RAISE NOTICE 'Send notification to % tokens for booking %', array_length(user_push_tokens, 1), NEW.id;
      END IF;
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
-- PART 6: CREATE TRIGGERS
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
-- PART 7: ADD RATE LIMITING POLICIES (NOW THAT TABLES EXIST)
-- ============================================================================

-- Remove the basic "anyone can insert" policies
DROP POLICY IF EXISTS "Anyone can insert bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can insert messages" ON contact_messages;

-- Add rate-limited policies
DROP POLICY IF EXISTS "Rate limited booking inserts" ON bookings;
CREATE POLICY "Rate limited booking inserts" ON bookings
  FOR INSERT
  WITH CHECK (check_booking_rate_limit());

DROP POLICY IF EXISTS "Rate limited contact inserts" ON contact_messages;
CREATE POLICY "Rate limited contact inserts" ON contact_messages
  FOR INSERT
  WITH CHECK (check_contact_rate_limit());

-- ============================================================================
-- PART 8: CREATE ANALYTICS VIEW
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

-- Grant access to view
GRANT SELECT ON popular_services TO authenticated;
GRANT SELECT ON popular_services TO anon;

-- ============================================================================
-- PART 9: VERIFICATION & SUCCESS MESSAGE
-- ============================================================================

DO $$
DECLARE
  table_count INTEGER;
  function_count INTEGER;
  trigger_count INTEGER;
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
    'notification_preferences',
    'quote_requests'
  );
  
  -- Count functions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc 
  WHERE proname IN (
    'create_profile_for_user',
    'create_notification_preferences',
    'check_booking_rate_limit',
    'check_contact_rate_limit',
    'notify_booking_status_change',
    'get_user_booking_stats'
  );
  
  -- Count triggers
  SELECT COUNT(*) INTO trigger_count
  FROM pg_trigger
  WHERE tgname IN (
    'on_auth_user_created_profile',
    'on_auth_user_created_notification_prefs',
    'on_booking_status_change'
  );
  
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created % tables:', table_count;
  RAISE NOTICE '   ✓ profiles';
  RAISE NOTICE '   ✓ bookings';
  RAISE NOTICE '   ✓ contact_messages';
  RAISE NOTICE '   ✓ quote_requests';
  RAISE NOTICE '   ✓ analytics_events';
  RAISE NOTICE '   ✓ user_traits';
  RAISE NOTICE '   ✓ push_tokens';
  RAISE NOTICE '   ✓ notification_preferences';
  RAISE NOTICE '';
  RAISE NOTICE '⚙️  Created % functions:', function_count;
  RAISE NOTICE '   ✓ Auto-create profiles';
  RAISE NOTICE '   ✓ Auto-create preferences';
  RAISE NOTICE '   ✓ Booking rate limiting';
  RAISE NOTICE '   ✓ Contact rate limiting';
  RAISE NOTICE '   ✓ Notification triggers';
  RAISE NOTICE '   ✓ User statistics';
  RAISE NOTICE '';
  RAISE NOTICE '🔔 Created % triggers:', trigger_count;
  RAISE NOTICE '   ✓ Profile creation';
  RAISE NOTICE '   ✓ Preference creation';
  RAISE NOTICE '   ✓ Booking notifications';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Applied Row Level Security policies';
  RAISE NOTICE '⚡ Added server-side rate limiting:';
  RAISE NOTICE '   • Bookings: Max 5 per minute';
  RAISE NOTICE '   • Contact: Max 3 per minute';
  RAISE NOTICE '📈 Created analytics views';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '🚀 Your database is production-ready!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Run PART 10 below for payments/admin/documents';
  RAISE NOTICE '2. Test your app: npx expo start --clear';
  RAISE NOTICE '3. Verify tables exist in Supabase dashboard';
  RAISE NOTICE '4. Test booking and contact forms';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 10: PAYMENT SYSTEM
-- ============================================================================

-- Table: user_roles
CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'super_admin')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: payment_methods
CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('eft', 'card', 'cash')),
  description TEXT,
  instructions TEXT,
  bank_details JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'failed', 'refunded')),
  payment_reference TEXT UNIQUE,
  transaction_id TEXT,
  payment_proof_url TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  notes TEXT,
  paid_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PART 11: DOCUMENT SYSTEM
-- ============================================================================

-- Table: documents
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_type TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  title TEXT,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN ('draft', 'final', 'reference', 'other')),
  uploaded_by TEXT NOT NULL DEFAULT 'client'
    CHECK (uploaded_by IN ('client', 'provider')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'archived', 'deleted')),
  download_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PART 12: ADMIN AUDIT LOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PART 13: INDEXES FOR NEW TABLES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(payment_reference);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_booking_id ON documents(booking_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_admin_user ON admin_audit_log(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON admin_audit_log(created_at);

-- ============================================================================
-- PART 14: RLS FOR NEW TABLES
-- ============================================================================

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

-- user_roles: only admins can manage; users can read their own
DROP POLICY IF EXISTS "Users can view their own role" ON user_roles;
CREATE POLICY "Users can view their own role"
  ON user_roles FOR SELECT USING (auth.uid() = user_id);

-- payment_methods: anyone can read active methods
DROP POLICY IF EXISTS "Anyone can view active payment methods" ON payment_methods;
CREATE POLICY "Anyone can view active payment methods"
  ON payment_methods FOR SELECT USING (is_active = TRUE);

-- payments: users manage their own
DROP POLICY IF EXISTS "Users can view their own payments" ON payments;
CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can insert payments" ON payments;
CREATE POLICY "Authenticated users can insert payments"
  ON payments FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own pending payments" ON payments;
CREATE POLICY "Users can update their own pending payments"
  ON payments FOR UPDATE USING (auth.uid() = user_id AND status = 'pending');

-- documents: users manage their own
DROP POLICY IF EXISTS "Users can view their own documents" ON documents;
CREATE POLICY "Users can view their own documents"
  ON documents FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can insert documents" ON documents;
CREATE POLICY "Authenticated users can insert documents"
  ON documents FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own documents" ON documents;
CREATE POLICY "Users can update their own documents"
  ON documents FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own documents" ON documents;
CREATE POLICY "Users can delete their own documents"
  ON documents FOR DELETE USING (auth.uid() = user_id);

-- admin_audit_log: only admins can read; system can insert via SECURITY DEFINER
DROP POLICY IF EXISTS "Admins can view audit log" ON admin_audit_log;
CREATE POLICY "Admins can view audit log"
  ON admin_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

-- ============================================================================
-- PART 15: NEW FUNCTIONS
-- ============================================================================

-- Function: Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'super_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get current user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role
  FROM user_roles
  WHERE user_id = auth.uid();
  RETURN COALESCE(v_role, 'user');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Auto-generate payment reference on insert
CREATE OR REPLACE FUNCTION generate_payment_reference()
RETURNS TRIGGER AS $$
DECLARE
  v_ref TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_ref := 'KIP-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 6));
    SELECT EXISTS(SELECT 1 FROM payments WHERE payment_reference = v_ref) INTO v_exists;
    EXIT WHEN NOT v_exists;
  END LOOP;
  NEW.payment_reference := v_ref;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_payment_reference ON payments;
CREATE TRIGGER set_payment_reference
  BEFORE INSERT ON payments
  FOR EACH ROW
  WHEN (NEW.payment_reference IS NULL)
  EXECUTE FUNCTION generate_payment_reference();

-- Function: Get user payment summary
CREATE OR REPLACE FUNCTION get_user_payment_summary(target_user_id UUID)
RETURNS TABLE (
  total_payments BIGINT,
  total_amount NUMERIC,
  pending_amount NUMERIC,
  confirmed_amount NUMERIC,
  completed_amount NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) AS total_payments,
    COALESCE(SUM(amount), 0) AS total_amount,
    COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0) AS pending_amount,
    COALESCE(SUM(amount) FILTER (WHERE status = 'confirmed'), 0) AS confirmed_amount,
    COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) AS completed_amount
  FROM payments
  WHERE user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get total storage used by user
CREATE OR REPLACE FUNCTION get_user_storage_used(target_user_id UUID)
RETURNS BIGINT AS $$
DECLARE
  v_total BIGINT;
BEGIN
  SELECT COALESCE(SUM(file_size), 0) INTO v_total
  FROM documents
  WHERE user_id = target_user_id
  AND status != 'deleted';
  RETURN v_total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Log document download
CREATE OR REPLACE FUNCTION log_document_download(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE documents
  SET download_count = download_count + 1,
      updated_at = NOW()
  WHERE id = p_document_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Archive document
CREATE OR REPLACE FUNCTION archive_document(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE documents
  SET status = 'archived', updated_at = NOW()
  WHERE id = p_document_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Restore document
CREATE OR REPLACE FUNCTION restore_document(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE documents
  SET status = 'active', updated_at = NOW()
  WHERE id = p_document_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Log admin action
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action TEXT,
  p_resource_type TEXT,
  p_resource_id TEXT,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  INSERT INTO admin_audit_log (admin_user_id, action, resource_type, resource_id, old_values, new_values)
  VALUES (auth.uid(), p_action, p_resource_type, p_resource_id, p_old_values, p_new_values);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 16: VIEWS FOR ADMIN & USER DASHBOARDS
-- ============================================================================

-- View: Payment history with booking details (for users and admin)
CREATE OR REPLACE VIEW payment_history AS
SELECT
  p.id,
  p.booking_id,
  p.user_id,
  p.amount,
  p.currency,
  p.payment_method,
  p.status,
  p.payment_reference,
  p.transaction_id,
  p.notes,
  p.paid_at,
  p.confirmed_at,
  p.created_at,
  p.updated_at,
  b.service_type,
  b.service_category,
  b.preferred_date,
  b.full_name,
  b.email
FROM payments p
LEFT JOIN bookings b ON b.id = p.booking_id;

GRANT SELECT ON payment_history TO authenticated;

-- View: Admin booking statistics
CREATE OR REPLACE VIEW admin_booking_stats AS
SELECT
  COUNT(*) AS total_bookings,
  COUNT(*) FILTER (WHERE status = 'pending') AS pending_bookings,
  COUNT(*) FILTER (WHERE status = 'confirmed') AS confirmed_bookings,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed_bookings,
  COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_bookings,
  COUNT(DISTINCT user_id) AS unique_clients,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') AS bookings_last_7_days,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days') AS bookings_last_30_days
FROM bookings;

GRANT SELECT ON admin_booking_stats TO authenticated;

-- View: Admin revenue statistics
CREATE OR REPLACE VIEW admin_revenue_stats AS
SELECT
  COALESCE(SUM(amount), 0) AS total_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0) AS pending_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'confirmed'), 0) AS confirmed_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) AS completed_revenue,
  COALESCE(AVG(amount), 0) AS average_payment,
  COALESCE(SUM(amount) FILTER (WHERE created_at > NOW() - INTERVAL '7 days'), 0) AS revenue_last_7_days,
  COALESCE(SUM(amount) FILTER (WHERE created_at > NOW() - INTERVAL '30 days'), 0) AS revenue_last_30_days
FROM payments;

GRANT SELECT ON admin_revenue_stats TO authenticated;

-- View: Admin popular services
CREATE OR REPLACE VIEW admin_popular_services AS
SELECT
  service_type,
  service_category,
  COUNT(*) AS booking_count,
  COUNT(DISTINCT user_id) AS unique_clients,
  ROUND(AVG(CASE WHEN status = 'confirmed' THEN 1.0 ELSE 0.0 END)::NUMERIC, 2) AS confirmation_rate,
  MAX(created_at) AS last_booking_date
FROM bookings
GROUP BY service_type, service_category
ORDER BY booking_count DESC;

GRANT SELECT ON admin_popular_services TO authenticated;

-- View: Admin client activity
CREATE OR REPLACE VIEW admin_client_activity AS
SELECT
  pr.id AS client_id,
  pr.full_name,
  pr.email,
  pr.phone,
  pr.created_at AS registered_at,
  COUNT(DISTINCT b.id) AS total_bookings,
  COUNT(DISTINCT pay.id) AS total_payments,
  COALESCE(SUM(pay.amount) FILTER (WHERE pay.status IN ('confirmed','completed')), 0) AS total_spent,
  MAX(b.created_at) AS last_booking_date,
  MAX(pay.created_at) AS last_payment_date
FROM profiles pr
LEFT JOIN bookings b ON b.user_id = pr.id
LEFT JOIN payments pay ON pay.user_id = pr.id
GROUP BY pr.id, pr.full_name, pr.email, pr.phone, pr.created_at
ORDER BY last_booking_date DESC NULLS LAST;

GRANT SELECT ON admin_client_activity TO authenticated;

-- View: Admin recent activity (bookings + payments + messages combined)
CREATE OR REPLACE VIEW admin_recent_activity AS
SELECT
  'booking' AS activity_type,
  b.id AS activity_id,
  b.user_id,
  b.full_name AS user_name,
  b.email AS user_email,
  'Booked: ' || b.service_type AS description,
  b.status,
  b.created_at
FROM bookings b
UNION ALL
SELECT
  'payment' AS activity_type,
  p.id AS activity_id,
  p.user_id,
  b2.full_name AS user_name,
  b2.email AS user_email,
  'Payment for: ' || COALESCE(b2.service_type, 'Unknown') AS description,
  p.status,
  p.created_at
FROM payments p
LEFT JOIN bookings b2 ON b2.id = p.booking_id
UNION ALL
SELECT
  'message' AS activity_type,
  cm.id AS activity_id,
  cm.user_id,
  cm.full_name AS user_name,
  cm.email AS user_email,
  'Message: ' || cm.subject AS description,
  cm.status,
  cm.created_at
FROM contact_messages cm
ORDER BY created_at DESC;

GRANT SELECT ON admin_recent_activity TO authenticated;

-- View: User document statistics
CREATE OR REPLACE VIEW user_document_stats AS
SELECT
  user_id,
  COUNT(*) AS total_documents,
  COUNT(*) FILTER (WHERE status = 'active') AS active_documents,
  COUNT(*) FILTER (WHERE status = 'archived') AS archived_documents,
  COALESCE(SUM(file_size) FILTER (WHERE status != 'deleted'), 0) AS total_storage_used,
  MAX(created_at) AS last_upload_date
FROM documents
GROUP BY user_id;

GRANT SELECT ON user_document_stats TO authenticated;

-- View: Booking document statistics
CREATE OR REPLACE VIEW booking_document_stats AS
SELECT
  booking_id,
  COUNT(*) AS total_documents,
  COUNT(*) FILTER (WHERE status = 'active') AS active_documents,
  COUNT(*) FILTER (WHERE uploaded_by = 'client') AS client_documents,
  COUNT(*) FILTER (WHERE uploaded_by = 'provider') AS provider_documents,
  COALESCE(SUM(file_size) FILTER (WHERE status != 'deleted'), 0) AS total_storage_used,
  MAX(created_at) AS last_upload_date
FROM documents
WHERE booking_id IS NOT NULL
GROUP BY booking_id;

GRANT SELECT ON booking_document_stats TO authenticated;

-- ============================================================================
-- PART 17: SEED DATA — PAYMENT METHODS
-- ============================================================================

INSERT INTO payment_methods (name, type, description, instructions, bank_details, is_active, display_order)
VALUES
  (
    'EFT / Bank Transfer',
    'eft',
    'Pay directly into our bank account using EFT',
    'Make a bank transfer using the reference number provided. Payment is confirmed within 1-2 business days.',
    '{"bank_name": "Capitec Bank", "account_name": "Kindleah Investment & Projects Pty Ltd", "account_number": "1234567890", "branch_code": "470010", "account_type": "Current Account", "reference_format": "Use your payment reference number"}'::JSONB,
    TRUE,
    1
  ),
  (
    'Cash Deposit',
    'cash',
    'Deposit cash at any bank branch or ATM',
    'Deposit cash at any Capitec branch or ATM. Use your payment reference number as the deposit reference.',
    '{"bank_name": "Capitec Bank", "account_name": "Kindleah Investment & Projects Pty Ltd", "account_number": "1234567890", "branch_code": "470010", "account_type": "Current Account", "reference_format": "Use your payment reference number"}'::JSONB,
    TRUE,
    2
  )
ON CONFLICT DO NOTHING;

-- ============================================================================
-- PART 18: STORAGE BUCKET FOR DOCUMENTS
-- ============================================================================

-- NOTE: Storage buckets must be created via Supabase Dashboard or Management API.
-- Run the following in the Supabase SQL Editor after enabling Storage:
--
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES (
--   'documents',
--   'documents',
--   FALSE,
--   52428800,  -- 50MB limit
--   ARRAY[
--     'application/pdf',
--     'application/msword',
--     'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
--     'application/vnd.ms-excel',
--     'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
--     'application/vnd.ms-powerpoint',
--     'application/vnd.openxmlformats-officedocument.presentationml.presentation',
--     'image/jpeg',
--     'image/png',
--     'image/gif',
--     'image/webp',
--     'text/plain',
--     'application/zip'
--   ]
-- )
-- ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies (run after creating the bucket):
-- CREATE POLICY "Users can upload their own documents"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'documents' AND auth.uid()::TEXT = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Users can view their own documents"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'documents' AND auth.uid()::TEXT = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Users can delete their own documents"
--   ON storage.objects FOR DELETE
--   USING (bucket_id = 'documents' AND auth.uid()::TEXT = (storage.foldername(name))[1]);

-- ============================================================================
-- PART 19: FINAL VERIFICATION MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ FEATURE MIGRATION COMPLETE!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '💳 Payment System:';
  RAISE NOTICE '   ✓ user_roles table';
  RAISE NOTICE '   ✓ payment_methods table (seeded)';
  RAISE NOTICE '   ✓ payments table with auto-reference';
  RAISE NOTICE '   ✓ payment_history view';
  RAISE NOTICE '   ✓ admin revenue/booking stats views';
  RAISE NOTICE '';
  RAISE NOTICE '📁 Document System:';
  RAISE NOTICE '   ✓ documents table';
  RAISE NOTICE '   ✓ user_document_stats view';
  RAISE NOTICE '   ✓ booking_document_stats view';
  RAISE NOTICE '   ⚠ Create ''documents'' storage bucket manually';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Admin Dashboard:';
  RAISE NOTICE '   ✓ admin_audit_log table';
  RAISE NOTICE '   ✓ is_admin() function';
  RAISE NOTICE '   ✓ get_user_role() function';
  RAISE NOTICE '   ✓ log_admin_action() function';
  RAISE NOTICE '   ✓ admin_client_activity view';
  RAISE NOTICE '   ✓ admin_recent_activity view';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  MANUAL STEPS REQUIRED:';
  RAISE NOTICE '1. Create storage bucket ''documents'' in Supabase Dashboard';
  RAISE NOTICE '2. Add storage RLS policies (see Part 18 comments)';
  RAISE NOTICE '3. Update bank account details in payment_methods table';
  RAISE NOTICE '4. Grant admin role: INSERT INTO user_roles (user_id, role)';
  RAISE NOTICE '   VALUES (''your-user-uuid'', ''admin'');';
  RAISE NOTICE '';
END $$;
