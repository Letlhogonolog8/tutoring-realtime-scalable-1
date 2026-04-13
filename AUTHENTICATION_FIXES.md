# 🔧 Authentication Fixes Required

## Critical Issues Found

### 1. ❌ Missing Payments Table
**Severity:** CRITICAL  
**Impact:** Admin dashboard will crash

**Fix:** Add payments table to `DEPLOY_FINAL.sql`:

```sql
-- Add after notification_preferences table
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  payment_method TEXT NOT NULL,
  payment_reference TEXT,
  transaction_id TEXT,
  status TEXT DEFAULT 'pending',
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own payments" ON payments;
CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can insert payments" ON payments;
CREATE POLICY "Anyone can insert payments"
  ON payments FOR INSERT
  WITH CHECK (true);
```

---

### 2. ❌ Incomplete SQL Migration
**Severity:** CRITICAL  
**Impact:** Database setup fails completely

**Fix:** Complete the `create_profile_for_user()` function in `DEPLOY_FINAL.sql`:

```sql
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'user'  -- Default role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_user();
```

---

### 3. ❌ Admin Role Check Race Condition
**Severity:** HIGH  
**Impact:** Admins denied access on first login

**Fix:** Update `lib/auth.tsx` signIn function:

```typescript
const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (!error && data.user) {
    // Wait for profile to be created/loaded
    await new Promise(resolve => setTimeout(resolve, 500));
    await fetchProfile(data.user.id);
  }
  return { error };
};
```

---

### 4. ❌ Missing Role Initialization
**Severity:** MEDIUM  
**Impact:** New users have NULL role

**Fix:** Update `lib/auth.tsx` signUp function:

```typescript
const signUp = async (email: string, password: string, fullName: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });
  if (!error && data.user) {
    // Manually create profile with role
    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName,
      email: email,
      role: 'user',  // ✅ Add this
    });
    await fetchProfile(data.user.id);
  }
  return { error };
};
```

---

### 5. ❌ No Student Login Validation
**Severity:** LOW  
**Impact:** Role separation not enforced

**Fix:** Add validation in `components/AuthModal.tsx` handleSignIn:

```typescript
// After admin check
if (loginType === 'client' && isAdmin) {
  await signOut();
  setError('Please use the Admin Login for administrator accounts.');
  setLoading(false);
  return;
}
```

---

## 🚀 Quick Fix Priority

1. **FIRST:** Complete `DEPLOY_FINAL.sql` (add payments table + complete function)
2. **SECOND:** Update `lib/auth.tsx` (add role initialization + delay)
3. **THIRD:** Update `components/AuthModal.tsx` (add client validation)
4. **FOURTH:** Deploy database migration
5. **FIFTH:** Promote first admin: `SELECT promote_to_admin('your-email@example.com');`

---

## ✅ Testing Checklist

After fixes:
- [ ] Student can sign up and login
- [ ] Student cannot access admin dashboard
- [ ] Admin can login via admin portal
- [ ] Admin cannot login via client portal
- [ ] Admin dashboard loads without errors
- [ ] Payment data displays correctly
- [ ] Profile role is set correctly on signup

---

## 📝 Additional Recommendations

1. Add environment variable for first admin email
2. Create admin seeding script for development
3. Add role-based route guards in `app/_layout.tsx`
4. Implement session timeout for admin users
5. Add 2FA for admin accounts (future enhancement)
