# 🚨 CRITICAL FIXES - DO THIS NOW

This guide will help you fix the critical security issues in **under 1 hour**.

---

## 🔴 FIX #1: Remove Hardcoded API Keys (15 minutes)

### Step 1: Create Environment File

Create a new file `.env` in the project root:

```bash
# .env
EXPO_PUBLIC_SUPABASE_URL=https://ewcfclsyuglvmlkdifvf.databasepad.com
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IjdmZTI2MjJhLTAxNWItNDY1OC1hNGI4LWVmYjkyNzhiY2ZjOCJ9.eyJwcm9qZWN0SWQiOiJld2NmY2xzeXVnbHZtbGtkaWZ2ZiIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzc1ODU3MzYzLCJleHAiOjIwOTEyMTczNjMsImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.UTrUJ1jqFmrRfG5Z5hI3mHqE51EtHkiKd53gzGDTCAI
```

### Step 2: Update .gitignore

Add to `.gitignore`:

```bash
# Environment variables
.env
.env.local
.env.production
```

### Step 3: Install dotenv

```bash
npm install dotenv
```

### Step 4: Update app/lib/supabase.ts

Replace the entire file with:

```typescript
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Get credentials from environment variables
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || Constants.expoConfig?.extra?.supabaseUrl || '';
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || Constants.expoConfig?.extra?.supabaseAnonKey || '';

// Validate credentials exist
if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials. Please check your .env file.');
}

// Initialize database client
const supabase = createClient(supabaseUrl, supabaseKey);

export { supabase };
```

### Step 5: Update app.json

Add this to `app.json`:

```json
{
  "expo": {
    "name": "TutorConnect Platform",
    "slug": "tutoring-realtime-scalable-1",
    "extra": {
      "supabaseUrl": process.env.EXPO_PUBLIC_SUPABASE_URL,
      "supabaseAnonKey": process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
    }
  }
}
```

### Step 6: Test It Works

```bash
npm start
```

If you see the app running without errors, you're good! ✅

### Step 7: Rotate Your API Keys (IMPORTANT!)

Since your keys were exposed, you should rotate them:

1. Go to Supabase Dashboard
2. Settings → API
3. Click "Reset" on the anon key
4. Update your `.env` file with the new key
5. Restart your app

**Time Required:** 15 minutes  
**Status:** ✅ COMPLETE THIS NOW

---

## 🔴 FIX #2: Deploy Database Migration (10 minutes)

### Option A: Supabase Dashboard (Easiest)

1. Go to https://supabase.com/dashboard
2. Select your project
3. Click "SQL Editor" in the left sidebar
4. Click "New Query"
5. Copy the entire contents of `supabase/migrations/20240115_analytics_and_notifications.sql`
6. Paste into the SQL editor
7. Click "Run" (bottom right)
8. Wait for "Success" message

### Option B: Supabase CLI

```bash
# Install CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref ewcfclsyuglvmlkdifvf

# Push migration
supabase db push
```

### Verify It Worked

Run this query in SQL Editor:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('analytics_events', 'user_traits', 'push_tokens', 'notification_preferences');
```

You should see 4 tables. ✅

**Time Required:** 10 minutes  
**Status:** ✅ COMPLETE THIS NOW

---

## 🟡 FIX #3: Add Basic Error Monitoring (20 minutes)

### Step 1: Install Sentry

```bash
npm install @sentry/react-native
```

### Step 2: Get Sentry DSN

1. Go to https://sentry.io (create free account)
2. Create new project (React Native)
3. Copy your DSN (looks like: https://xxx@xxx.ingest.sentry.io/xxx)

### Step 3: Add to .env

```bash
# Add to .env
EXPO_PUBLIC_SENTRY_DSN=your_sentry_dsn_here
```

### Step 4: Update app/_layout.tsx

Add at the top:

```typescript
import * as Sentry from '@sentry/react-native';

// Initialize Sentry
if (!__DEV__) {
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    environment: 'production',
    tracesSampleRate: 1.0,
  });
}
```

### Step 5: Test It

Intentionally cause an error and check Sentry dashboard.

**Time Required:** 20 minutes  
**Status:** ⚠️ HIGHLY RECOMMENDED

---

## 🟡 FIX #4: Add Server-Side Rate Limiting (15 minutes)

### Update Supabase RLS Policies

Run this in Supabase SQL Editor:

```sql
-- Rate limit bookings (max 5 per minute per user)
CREATE OR REPLACE FUNCTION check_booking_rate_limit()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT COUNT(*) 
    FROM bookings 
    WHERE user_id = auth.uid() 
    AND created_at > NOW() - INTERVAL '1 minute'
  ) < 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add policy
DROP POLICY IF EXISTS "rate_limit_bookings" ON bookings;
CREATE POLICY "rate_limit_bookings" ON bookings
  FOR INSERT
  WITH CHECK (check_booking_rate_limit());

-- Rate limit contact messages (max 3 per minute per user)
CREATE OR REPLACE FUNCTION check_contact_rate_limit()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT COUNT(*) 
    FROM contact_messages 
    WHERE user_id = auth.uid() 
    AND created_at > NOW() - INTERVAL '1 minute'
  ) < 3;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add policy
DROP POLICY IF EXISTS "rate_limit_contact" ON contact_messages;
CREATE POLICY "rate_limit_contact" ON contact_messages
  FOR INSERT
  WITH CHECK (check_contact_rate_limit());
```

**Time Required:** 15 minutes  
**Status:** ⚠️ HIGHLY RECOMMENDED

---

## ✅ VERIFICATION CHECKLIST

After completing the fixes above, verify:

### Security
- [ ] No API keys in `app/lib/supabase.ts`
- [ ] `.env` file exists with credentials
- [ ] `.env` is in `.gitignore`
- [ ] App still runs correctly
- [ ] Consider rotating exposed keys

### Database
- [ ] Migration deployed successfully
- [ ] 4 new tables exist in Supabase
- [ ] RLS policies are active
- [ ] Test inserting data works

### Monitoring
- [ ] Sentry installed (optional but recommended)
- [ ] Sentry DSN configured
- [ ] Test error appears in Sentry dashboard

### Rate Limiting
- [ ] Server-side rate limit functions created
- [ ] Policies applied to tables
- [ ] Test rate limiting works

---

## 🚀 AFTER FIXES - NEXT STEPS

Once you've completed the critical fixes:

1. **Test Everything**
   - Run app on physical device
   - Test all features
   - Verify nothing broke

2. **Deploy to Staging**
   - Create staging Supabase project
   - Deploy to TestFlight (iOS) or Internal Testing (Android)
   - Test with real users

3. **Complete Security Audit**
   - Review all RLS policies
   - Test authentication flows
   - Check for other vulnerabilities

4. **Prepare for Launch**
   - Build production apps
   - Create app store listings
   - Set up support channels

---

## 📞 NEED HELP?

### Common Issues

**"Missing Supabase credentials" error:**
- Make sure `.env` file exists
- Restart Expo dev server
- Check environment variable names match

**Migration fails:**
- Check for syntax errors
- Run queries one at a time
- Check Supabase logs for details

**Sentry not working:**
- Make sure DSN is correct
- Only works in production builds
- Check Sentry dashboard for issues

---

## ⏱️ TOTAL TIME REQUIRED

- Fix #1 (API Keys): 15 minutes ✅ CRITICAL
- Fix #2 (Database): 10 minutes ✅ CRITICAL
- Fix #3 (Monitoring): 20 minutes ⚠️ RECOMMENDED
- Fix #4 (Rate Limiting): 15 minutes ⚠️ RECOMMENDED

**Total:** 60 minutes to fix all critical issues

---

## 🎯 SUCCESS CRITERIA

After completing these fixes, your app will be:
- ✅ Secure (no exposed credentials)
- ✅ Functional (database ready)
- ✅ Monitored (errors tracked)
- ✅ Protected (rate limited)

**You'll be ready for staging deployment!**

---

**Start with Fix #1 and #2 - they are CRITICAL! 🚨**
