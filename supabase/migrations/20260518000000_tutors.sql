-- ============================================================================
-- TUTORS MIGRATION
-- ============================================================================

-- Update profiles role constraint to include tutor
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'tutor', 'admin'));

-- Create tutors table for tutor profile details
CREATE TABLE IF NOT EXISTS tutors (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  bio text,
  specializations text[] DEFAULT '{}',
  qualifications text,
  experience_years integer DEFAULT 0,
  hourly_rate numeric(10,2),
  is_active boolean DEFAULT true,
  profile_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutors_is_active ON tutors(is_active);
CREATE INDEX IF NOT EXISTS idx_tutors_email ON tutors(email);

ALTER TABLE tutors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage tutors" ON tutors;
CREATE POLICY "Admins can manage tutors"
  ON tutors FOR ALL
  USING (is_admin());

DROP POLICY IF EXISTS "Anyone can view active tutors" ON tutors;
CREATE POLICY "Anyone can view active tutors"
  ON tutors FOR SELECT
  USING (is_active = true OR is_admin());

-- Update updated_at on change
CREATE OR REPLACE FUNCTION update_tutors_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tutors_updated_at ON tutors;
CREATE TRIGGER tutors_updated_at
  BEFORE UPDATE ON tutors
  FOR EACH ROW EXECUTE FUNCTION update_tutors_updated_at();

-- ============================================================================
-- ADMIN TUTOR FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION admin_create_tutor(
  p_full_name text,
  p_email text,
  p_phone text DEFAULT NULL,
  p_bio text DEFAULT NULL,
  p_specializations text[] DEFAULT '{}',
  p_qualifications text DEFAULT NULL,
  p_experience_years integer DEFAULT 0,
  p_hourly_rate numeric DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  INSERT INTO tutors (
    full_name, email, phone, bio, specializations,
    qualifications, experience_years, hourly_rate, created_by
  )
  VALUES (
    p_full_name, p_email, p_phone, p_bio, p_specializations,
    p_qualifications, p_experience_years, p_hourly_rate, auth.uid()
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION admin_toggle_tutor_active(p_tutor_id uuid, p_is_active boolean)
RETURNS void AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  UPDATE tutors SET is_active = p_is_active WHERE id = p_tutor_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- UPDATE OVERVIEW STATS VIEWS
-- ============================================================================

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
  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as bookings_last_30_days,
  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '60 days' AND created_at < CURRENT_DATE - INTERVAL '30 days') as bookings_prev_30_days
FROM bookings
WHERE deleted_at IS NULL;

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
  COALESCE(SUM(amount) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'), 0) as revenue_last_30_days,
  COALESCE(SUM(amount) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '60 days' AND created_at < CURRENT_DATE - INTERVAL '30 days'), 0) as revenue_prev_30_days,
  (SELECT COUNT(*) FROM profiles WHERE role = 'student') as total_clients,
  (SELECT COUNT(*) FROM tutors WHERE is_active = true) as active_tutors,
  (SELECT COUNT(*) FROM contact_messages WHERE status = 'unread' AND deleted_at IS NULL) as unread_messages
FROM payments;
