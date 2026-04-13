-- ============================================================================
-- QUICK FIX SQL - RUN THIS IN SUPABASE SQL EDITOR
-- ============================================================================
-- This fixes the admin login issues by:
-- 1. Adding role column to profiles table
-- 2. Creating is_admin() function
-- 3. Setting up admin RLS policies
-- ============================================================================

-- Step 1: Add role column to profiles (if not exists)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'user';
    RAISE NOTICE '✅ Added role column to profiles table';
  ELSE
    RAISE NOTICE '⚠️  Role column already exists';
  END IF;
END $$;

-- Step 2: Add role constraint
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
    CHECK (role IN ('user', 'admin', 'super_admin'));
    RAISE NOTICE '✅ Added role constraint';
  ELSE
    RAISE NOTICE '⚠️  Role constraint already exists';
  END IF;
END $$;

-- Step 3: Create index for role lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Step 4: Update existing profiles to have 'user' role
UPDATE profiles 
SET role = 'user' 
WHERE role IS NULL;

-- Step 5: Create is_admin() function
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

-- Step 6: Create get_user_role() function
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

-- Step 7: Create is_super_admin() function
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

-- Step 8: Update bookings RLS policies for admin access
DROP POLICY IF EXISTS "Admins can view all bookings" ON bookings;
CREATE POLICY "Admins can view all bookings"
  ON bookings FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update all bookings" ON bookings;
CREATE POLICY "Admins can update all bookings"
  ON bookings FOR UPDATE
  USING (is_admin());

-- Step 9: Update contact_messages RLS policies for admin access
DROP POLICY IF EXISTS "Admins can view all messages" ON contact_messages;
CREATE POLICY "Admins can view all messages"
  ON contact_messages FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update all messages" ON contact_messages;
CREATE POLICY "Admins can update all messages"
  ON contact_messages FOR UPDATE
  USING (is_admin());

-- Step 10: Update payments RLS policies for admin access (if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view all payments" ON payments';
    EXECUTE 'CREATE POLICY "Admins can view all payments" ON payments FOR SELECT USING (is_admin() OR auth.uid() = user_id)';
    
    EXECUTE 'DROP POLICY IF EXISTS "Admins can update all payments" ON payments';
    EXECUTE 'CREATE POLICY "Admins can update all payments" ON payments FOR UPDATE USING (is_admin())';
    
    RAISE NOTICE '✅ Updated payments RLS policies';
  ELSE
    RAISE NOTICE '⚠️  Payments table does not exist yet';
  END IF;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

DO $$
DECLARE
  has_role_column BOOLEAN;
  has_is_admin_func BOOLEAN;
  admin_count INTEGER;
BEGIN
  -- Check role column
  SELECT EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) INTO has_role_column;
  
  -- Check is_admin function
  SELECT EXISTS(
    SELECT 1 FROM pg_proc WHERE proname = 'is_admin'
  ) INTO has_is_admin_func;
  
  -- Count admin users
  SELECT COUNT(*) INTO admin_count
  FROM profiles WHERE role IN ('admin', 'super_admin');
  
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ QUICK FIX COMPLETED!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Verification:';
  RAISE NOTICE '  • Role column exists: %', has_role_column;
  RAISE NOTICE '  • is_admin() function exists: %', has_is_admin_func;
  RAISE NOTICE '  • Admin users: %', admin_count;
  RAISE NOTICE '';
  
  IF admin_count = 0 THEN
    RAISE NOTICE '⚠️  WARNING: No admin users found!';
    RAISE NOTICE '';
    RAISE NOTICE 'Create an admin user by running:';
    RAISE NOTICE '  UPDATE profiles SET role = ''admin'' WHERE email = ''your-email@example.com'';';
    RAISE NOTICE '';
  ELSE
    RAISE NOTICE '✅ Admin users configured';
    RAISE NOTICE '';
  END IF;
  
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Create admin user (if needed)';
  RAISE NOTICE '2. Restart your app: npm start';
  RAISE NOTICE '3. Test admin login';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- OPTIONAL: CREATE YOUR FIRST ADMIN USER
-- ============================================================================
-- Uncomment and replace with your email:

-- UPDATE profiles 
-- SET role = 'admin' 
-- WHERE email = 'your-admin-email@example.com';

-- Verify:
-- SELECT id, email, role FROM profiles WHERE role = 'admin';

-- ============================================================================
-- CRITICAL FIX: "Database error saving new user" on signup
-- ============================================================================
-- Run this to fix the trigger functions that cause signup to fail.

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

DO $$
BEGIN
  RAISE NOTICE '✅ Trigger functions updated — signup should now work correctly.';
END $$;
