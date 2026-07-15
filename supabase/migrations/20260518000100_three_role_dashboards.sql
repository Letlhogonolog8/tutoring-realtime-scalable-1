-- ============================================================================
-- THREE ROLE DASHBOARDS: ONE ADMIN, STUDENTS, ADMIN-CREATED TUTORS
-- ============================================================================

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Public signups are students; tutors/admin are assigned only by Admin-side flows.
UPDATE profiles SET role = 'student' WHERE role = 'user';
UPDATE profiles SET role = 'admin' WHERE role = 'super_admin';
UPDATE profiles SET role = 'student' WHERE role IS NULL OR role NOT IN ('student', 'tutor', 'admin');

ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'tutor', 'admin'));

ALTER TABLE profiles ALTER COLUMN role SET DEFAULT 'student';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS must_change_password boolean DEFAULT false;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text AS $$
BEGIN
  RETURN COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'student');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Ensure auth-trigger-created profiles default to student, regardless of client metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, username, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    'student'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = excluded.email,
    full_name = COALESCE(NULLIF(excluded.full_name, ''), profiles.full_name),
    username = COALESCE(NULLIF(excluded.username, ''), profiles.username),
    updated_at = now();
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Bookings can be assigned to a tutor by Admin. Tutors must only see assigned bookings.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS assigned_tutor_id uuid REFERENCES tutors(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_assigned_tutor_id ON bookings(assigned_tutor_id);

DROP POLICY IF EXISTS "Tutors can view assigned bookings" ON bookings;
CREATE POLICY "Tutors can view assigned bookings"
  ON bookings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tutors
      WHERE tutors.id = bookings.assigned_tutor_id
        AND tutors.profile_user_id = auth.uid()
        AND tutors.is_active = true
    )
  );

-- Tutor profiles are private to Admin and the tutor themself.
DROP POLICY IF EXISTS "Anyone can view active tutors" ON tutors;
DROP POLICY IF EXISTS "Tutors can view own tutor profile" ON tutors;
CREATE POLICY "Tutors can view own tutor profile"
  ON tutors FOR SELECT
  USING (profile_user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Admins can manage tutors" ON tutors;
CREATE POLICY "Admins can manage tutors"
  ON tutors FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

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
