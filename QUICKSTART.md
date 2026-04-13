# Quick Start Guide - New Features

This guide will help you quickly test and deploy all the new integrations.

## 🚀 5-Minute Setup

### 1. Install Dependencies (Already Done)
```bash
npm install
```

Dependencies installed:
- ✅ expo-notifications
- ✅ @react-native-async-storage/async-storage

### 2. Deploy Database Migration

**Option A: Supabase Dashboard**
1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to SQL Editor
4. Copy contents of `supabase/migrations/20240115_analytics_and_notifications.sql`
5. Paste and click "Run"

**Option B: Supabase CLI**
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

### 3. Configure Deep Linking

In Supabase Dashboard → Authentication → URL Configuration:
```
Site URL: tutoring-realtime-scalable-1://
Redirect URLs: tutoring-realtime-scalable-1://auth
```

### 4. Start the App
```bash
npm start
```

---

## ✅ Test Each Feature

### Test 1: Offline Resilience (2 minutes)
1. Open the app
2. Go to Booking screen
3. Fill in your name and email
4. **Close the app completely**
5. Reopen the app
6. Go to Booking screen
7. ✅ Your data should be restored!

### Test 2: Rate Limiting (1 minute)
1. Fill out and submit a booking
2. Immediately try to submit another booking
3. ✅ You should see "Please wait X seconds" message

### Test 3: Error Boundary (1 minute)
1. The Error Boundary is already active
2. If any component crashes, you'll see a friendly error screen
3. ✅ No white screen of death!

### Test 4: Push Notifications (3 minutes)
**Note:** Must test on physical device, not simulator

1. Run on physical device:
   ```bash
   npm run android
   # or
   npm run ios
   ```
2. Grant notification permissions when prompted
3. Submit a booking
4. ✅ You should receive a notification!

### Test 5: Deep Linking (2 minutes)
1. Sign up or request password reset
2. Check your email
3. Click the magic link
4. ✅ App should open and authenticate you

---

## 🎨 Optional: Deploy AI Assistant

### Prerequisites
- OpenAI API key OR Google Gemini API key

### Steps
```bash
# 1. Install Supabase CLI
npm install -g supabase

# 2. Login
supabase login

# 3. Link project
supabase link --project-ref YOUR_PROJECT_REF

# 4. Set API key (choose one)
supabase secrets set OPENAI_API_KEY=sk-...
# OR
supabase secrets set GEMINI_API_KEY=...

# 5. Deploy function
supabase functions deploy ai-research-assistant

# 6. Test it
curl -i --location --request POST \
  'https://YOUR_PROJECT_REF.supabase.co/functions/v1/ai-research-assistant' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"message":"What is machine learning?"}'
```

### Integrate with ChatWidget
Update `app/components/ChatWidget.tsx`:
```typescript
import { supabase } from '../lib/supabase';

async function sendMessage(message: string) {
  const { data, error } = await supabase.functions.invoke('ai-research-assistant', {
    body: { message }
  });
  
  if (error) {
    console.error('AI Error:', error);
    return 'Sorry, I encountered an error.';
  }
  
  return data.message;
}
```

---

## 📊 Optional: Enable Analytics

### Option 1: Supabase-Based (No Setup Required)
Already implemented! Just use it:

```typescript
import { trackEvent, AnalyticsEvents } from './lib/analytics';

// Track events
trackEvent(AnalyticsEvents.BOOKING_COMPLETED, {
  service: 'Research Assistance',
  date: '2024-01-15'
});
```

View analytics in Supabase:
```sql
SELECT * FROM analytics_events ORDER BY timestamp DESC LIMIT 100;
SELECT * FROM popular_services;
```

### Option 2: PostHog (Recommended for Production)
```bash
npm install posthog-react-native
```

Update `app/lib/analytics.ts` - uncomment PostHog section and add your API key.

### Option 3: Mixpanel
```bash
npm install mixpanel-react-native
```

Update `app/lib/analytics.ts` - uncomment Mixpanel section and add your token.

---

## 🔍 Verify Everything Works

### Checklist
- [ ] App starts without errors
- [ ] Booking form saves/restores data
- [ ] Contact form saves/restores data
- [ ] Rate limiting shows countdown
- [ ] Notifications work on device
- [ ] Deep linking configured
- [ ] Database migration deployed
- [ ] Error boundary catches errors

### Check Logs
```bash
# Expo logs
npm start

# Supabase function logs (if deployed)
supabase functions logs ai-research-assistant
```

---

## 🐛 Troubleshooting

### "Module not found" errors
```bash
npm install
npx expo start --clear
```

### Notifications not working
- ✅ Test on physical device (not simulator)
- ✅ Grant permissions when prompted
- ✅ Check device notification settings

### Deep linking not working
- ✅ Verify scheme in app.json: `tutoring-realtime-scalable-1`
- ✅ Configure Supabase redirect URLs
- ✅ Test on physical device

### Database errors
- ✅ Deploy migration first
- ✅ Check Supabase dashboard for errors
- ✅ Verify RLS policies are enabled

### AI function errors
- ✅ Verify API key is set: `supabase secrets list`
- ✅ Check function logs: `supabase functions logs ai-research-assistant`
- ✅ Test locally first: `supabase functions serve`

---

## 📱 Build for Production

### Android
```bash
eas build --platform android
```

### iOS
```bash
eas build --platform ios
```

### Web
```bash
npm run build
```

---

## 📚 Next Steps

1. **Customize Notifications**
   - Edit `app/lib/notifications.ts`
   - Add custom notification sounds
   - Create notification categories

2. **Enhance Analytics**
   - Add more event tracking
   - Create custom dashboards
   - Set up automated reports

3. **Improve AI Assistant**
   - Fine-tune prompts
   - Add conversation memory
   - Implement streaming responses

4. **Add Admin Panel**
   - View all bookings
   - Send manual notifications
   - View analytics dashboard

---

## 💡 Pro Tips

1. **Test on Real Devices**
   - Notifications only work on physical devices
   - Deep linking works better on real devices

2. **Monitor Costs**
   - OpenAI can get expensive
   - Start with Gemini (cheaper)
   - Set up billing alerts

3. **Use Analytics**
   - Track everything from day 1
   - Make data-driven decisions
   - A/B test features

4. **Keep Dependencies Updated**
   ```bash
   npx expo install --check
   npm outdated
   ```

---

## 🎯 Success!

If you've completed all steps, you now have:
- ✅ Push notifications
- ✅ Offline resilience
- ✅ Rate limiting
- ✅ Error handling
- ✅ Image optimization
- ✅ Deep linking
- ✅ Analytics (optional)
- ✅ AI assistant (optional)

**Your app is now production-ready with enterprise-grade features!**

---

## 📞 Need Help?

- Check `INTEGRATIONS.md` for detailed feature docs
- Check `IMPLEMENTATION_SUMMARY.md` for technical details
- Check `supabase/functions/README.md` for Edge Function help
- Review inline code comments

---

**Happy coding! 🚀**
