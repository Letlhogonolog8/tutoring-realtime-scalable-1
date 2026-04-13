-- ============================================================================
-- ADMIN DASHBOARD MIGRATION
-- ============================================================================
-- Creates admin roles, permissions, and RLS policies for admin access
-- ============================================================================

-- ============================================================================
-- STEP 1: ADD ADMIN ROLE TO PROFILES
-- ============================================================================

-- Add role column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';

-- Create role enum constraint
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
    CHECK (role IN ('user', 'admin', 'super_admin'));
  END IF;
END $$;

-- Create index for role lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- ============================================================================
-- STEP 2: ADMIN HELPER FUNCTIONS
-- ============================================================================

-- Function: Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'super_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check if current user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'super_admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role
  FROM profiles
  WHERE id = auth.uid();
  
  RETURN COALESCE(user_role, 'user');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 3: UPDATE BOOKINGS RLS POLICIES FOR ADMIN ACCESS
-- ============================================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can view all bookings" ON bookings;
DROP POLICY IF EXISTS "Admins can update all bookings" ON bookings;

-- Admins can view all bookings
CREATE POLICY "Admins can view all bookings"
  ON bookings FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

-- Admins can update all bookings
CREATE POLICY "Admins can update all bookings"
  ON bookings FOR UPDATE
  USING (is_admin());

-- ============================================================================
-- STEP 4: UPDATE CONTACT_MESSAGES RLS POLICIES FOR ADMIN ACCESS
-- ============================================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can view all messages" ON contact_messages;
DROP POLICY IF EXISTS "Admins can update all messages" ON contact_messages;

-- Admins can view all messages
CREATE POLICY "Admins can view all messages"
  ON contact_messages FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

-- Admins can update all messages
CREATE POLICY "Admins can update all messages"
  ON contact_messages FOR UPDATE
  USING (is_admin());

-- ============================================================================
-- STEP 5: UPDATE PAYMENTS RLS POLICIES FOR ADMIN ACCESS
-- ============================================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can view all payments" ON payments;
DROP POLICY IF EXISTS "Admins can update all payments" ON payments;

-- Admins can view all payments
CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

-- Admins can update all payments
CREATE POLICY "Admins can update all payments"
  ON payments FOR UPDATE
  USING (is_admin());

-- ============================================================================
-- STEP 6: ADMIN ANALYTICS VIEWS
-- ============================================================================

-- View: Booking statistics
DROP VIEW IF EXISTS admin_booking_stats;
CREATE OR REPLACE VIEW admin_booking_stats AS
SELECT 
  COUNT(*) as total_bookings,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_bookings,
  COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_bookings,
  COUNT(*) FILTER (WHERE status = 'completed') as completed_bookings,
  COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled_bookings,
  COUNT(DISTINCT user_id) as unique_clients,
  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as bookings_last_7_days,
  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as bookings_last_30_days
FROM bookings;

-- View: Revenue statistics
DROP VIEW IF EXISTS admin_revenue_stats;
CREATE OR REPLACE VIEW admin_revenue_stats AS
SELECT 
  COUNT(*) as total_payments,
  COALESCE(SUM(amount), 0) as total_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0) as pending_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'confirmed'), 0) as confirmed_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) as completed_revenue,
  COALESCE(AVG(amount), 0) as average_payment,
  COALESCE(SUM(amount) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'), 0) as revenue_last_7_days,
  COALESCE(SUM(amount) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'), 0) as revenue_last_30_days
FROM payments;

-- View: Popular services
DROP VIEW IF EXISTS admin_popular_services;
CREATE OR REPLACE VIEW admin_popular_services AS
SELECT 
  service_type,
  service_category,
  COUNT(*) as booking_count,
  COUNT(DISTINCT user_id) as unique_clients,
  ROUND(AVG(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END)::NUMERIC, 2) as confirmation_rate,
  MAX(created_at) as last_booking_date
FROM bookings
GROUP BY service_type, service_category
ORDER BY booking_count DESC
LIMIT 10;

-- View: Client activity
DROP VIEW IF EXISTS admin_client_activity;
CREATE OR REPLACE VIEW admin_client_activity AS
SELECT 
  p.id as client_id,
  p.full_name,
  p.email,
  p.phone,
  p.created_at as registered_at,
  COUNT(DISTINCT b.id) as total_bookings,
  COUNT(DISTINCT pay.id) as total_payments,
  COALESCE(SUM(pay.amount), 0) as total_spent,
  MAX(b.created_at) as last_booking_date,
  MAX(pay.created_at) as last_payment_date
FROM profiles p
LEFT JOIN bookings b ON p.id = b.user_id
LEFT JOIN payments pay ON p.id = pay.user_id
WHERE p.role = 'user'
GROUP BY p.id, p.full_name, p.email, p.phone, p.created_at
ORDER BY total_bookings DESC;

-- View: Recent activity
DROP VIEW IF EXISTS admin_recent_activity;
CREATE OR REPLACE VIEW admin_recent_activity AS
SELECT 
  'booking' as activity_type,
  b.id as activity_id,
  b.user_id,
  p.full_name as user_name,
  p.email as user_email,
  b.service_type as description,
  b.status,
  b.created_at
FROM bookings b
LEFT JOIN profiles p ON b.user_id = p.id
UNION ALL
SELECT 
  'payment' as activity_type,
  pay.id as activity_id,
  pay.user_id,
  p.full_name as user_name,
  p.email as user_email,
  'Payment: ' || pay.payment_reference as description,
  pay.status,
  pay.created_at
FROM payments pay
LEFT JOIN profiles p ON pay.user_id = p.id
UNION ALL
SELECT 
  'message' as activity_type,
  cm.id as activity_id,
  cm.user_id,
  cm.full_name as user_name,
  cm.email as user_email,
  cm.subject as description,
  cm.status,
  cm.created_at
FROM contact_messages cm
ORDER BY created_at DESC
LIMIT 50;

-- ============================================================================
-- STEP 7: GRANT PERMISSIONS
-- ============================================================================

-- Grant access to admin views
GRANT SELECT ON admin_booking_stats TO authenticated;
GRANT SELECT ON admin_revenue_stats TO authenticated;
GRANT SELECT ON admin_popular_services TO authenticated;
GRANT SELECT ON admin_client_activity TO authenticated;
GRANT SELECT ON admin_recent_activity TO authenticated;

-- ============================================================================
-- STEP 8: CREATE ADMIN AUDIT LOG
-- ============================================================================

-- Admin audit log table
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'admin_audit_log'
      AND column_name = 'admin_user_id'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'admin_audit_log'
      AND column_name = 'admin_id'
  ) THEN
    ALTER TABLE admin_audit_log RENAME COLUMN admin_user_id TO admin_id;
  END IF;
END $$;

-- Index for audit log
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin_id ON admin_audit_log(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at ON admin_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_action ON admin_audit_log(action);

-- RLS for audit log
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit log
DROP POLICY IF EXISTS "Admins can view audit log" ON admin_audit_log;
CREATE POLICY "Admins can view audit log"
  ON admin_audit_log FOR SELECT
  USING (is_admin());

-- Function to log admin actions
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action TEXT,
  p_resource_type TEXT,
  p_resource_id UUID,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO admin_audit_log (
    admin_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values
  ) VALUES (
    auth.uid(),
    p_action,
    p_resource_type,
    p_resource_id,
    p_old_values,
    p_new_values
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 9: CREATE FIRST ADMIN USER (OPTIONAL)
-- ============================================================================

-- Function to promote user to admin (run manually with user email)
CREATE OR REPLACE FUNCTION promote_to_admin(user_email TEXT)
RETURNS VOID AS $$
DECLARE
  target_user_id UUID;
BEGIN
  -- Get user ID from email
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE email = user_email;
  
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found', user_email;
  END IF;
  
  -- Update profile role
  UPDATE profiles
  SET role = 'admin'
  WHERE id = target_user_id;
  
  -- Log the action
  PERFORM log_admin_action(
    'promote_to_admin',
    'profile',
    target_user_id,
    jsonb_build_object('role', 'user'),
    jsonb_build_object('role', 'admin')
  );
  
  RAISE NOTICE 'User % promoted to admin', user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 10: COMMENTS
-- ============================================================================

COMMENT ON FUNCTION is_admin IS 'Check if current user has admin or super_admin role';
COMMENT ON FUNCTION is_super_admin IS 'Check if current user has super_admin role';
COMMENT ON FUNCTION get_user_role IS 'Get the role of the current user';
COMMENT ON VIEW admin_booking_stats IS 'Aggregate statistics for all bookings';
COMMENT ON VIEW admin_revenue_stats IS 'Aggregate statistics for all payments';
COMMENT ON VIEW admin_popular_services IS 'Top 10 most popular services';
COMMENT ON VIEW admin_client_activity IS 'Client activity summary with bookings and payments';
COMMENT ON VIEW admin_recent_activity IS 'Recent activity across bookings, payments, and messages';
COMMENT ON TABLE admin_audit_log IS 'Audit log for all admin actions';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ ADMIN DASHBOARD MIGRATION COMPLETED!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created admin features:';
  RAISE NOTICE '   • Admin role system';
  RAISE NOTICE '   • RLS policies for admin access';
  RAISE NOTICE '   • 5 analytics views';
  RAISE NOTICE '   • Admin audit log';
  RAISE NOTICE '   • Helper functions';
  RAISE NOTICE '';
  RAISE NOTICE '🔐 To create first admin user, run:';
  RAISE NOTICE '   SELECT promote_to_admin(''your-email@example.com'');';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Admin dashboard is ready! 🚀';
  RAISE NOTICE '============================================';
END $$;
