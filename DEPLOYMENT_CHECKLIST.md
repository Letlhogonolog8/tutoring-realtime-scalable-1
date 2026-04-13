# Production Deployment Checklist

Use this checklist to ensure all features are properly deployed and tested before going live.

## 📋 Pre-Deployment Checklist

### Database Setup
- [ ] Deploy migration: `supabase/migrations/20240115_analytics_and_notifications.sql`
- [ ] Verify tables created: `analytics_events`, `user_traits`, `push_tokens`, `notification_preferences`
- [ ] Test RLS policies are working
- [ ] Verify triggers are active
- [ ] Check `popular_services` view returns data

### Supabase Configuration
- [ ] Set Site URL: `tutoring-realtime-scalable-1://`
- [ ] Set Redirect URL: `tutoring-realtime-scalable-1://auth`
- [ ] Enable email confirmations (if desired)
- [ ] Configure email templates
- [ ] Set up SMTP (if using custom email)

### App Configuration
- [ ] Verify `app.json` has notification plugin
- [ ] Verify scheme is set correctly
- [ ] Check all environment variables
- [ ] Update Supabase URL and keys (if changed)

### Dependencies
- [ ] Run `npm install` successfully
- [ ] No security vulnerabilities: `npm audit`
- [ ] All peer dependencies satisfied
- [ ] Expo SDK version compatible

---

## 🧪 Testing Checklist

### Feature: Offline Resilience
- [ ] Fill booking form partially
- [ ] Close app completely
- [ ] Reopen app
- [ ] Verify form data restored
- [ ] Submit booking successfully
- [ ] Verify draft cleared after submission
- [ ] Repeat for contact form

### Feature: Rate Limiting
- [ ] Submit a booking
- [ ] Try immediate second submission
- [ ] Verify cooldown message appears
- [ ] Verify countdown timer accurate
- [ ] Wait 30 seconds
- [ ] Verify can submit again
- [ ] Repeat for contact form

### Feature: Push Notifications
**Must test on physical device**
- [ ] Install app on Android device
- [ ] Grant notification permissions
- [ ] Submit booking
- [ ] Verify notification received
- [ ] Check notification content correct
- [ ] Test on iOS device (if applicable)
- [ ] Verify token saved in database

### Feature: Error Boundary
- [ ] App starts without errors
- [ ] Navigate through all screens
- [ ] Intentionally cause error (if possible)
- [ ] Verify error screen appears
- [ ] Click "Try Again"
- [ ] Verify recovery works

### Feature: Deep Linking
- [ ] Request password reset
- [ ] Check email received
- [ ] Click magic link
- [ ] Verify app opens
- [ ] Verify authentication works
- [ ] Test on both iOS and Android

### Feature: Image Optimization
- [ ] Images load quickly
- [ ] Images cached properly
- [ ] No broken images
- [ ] Check contact page logo

---

## 🚀 Optional Features Checklist

### AI Research Assistant (Optional)
- [ ] Install Supabase CLI
- [ ] Login to Supabase
- [ ] Link project
- [ ] Set OPENAI_API_KEY or GEMINI_API_KEY
- [ ] Deploy function: `supabase functions deploy ai-research-assistant`
- [ ] Test function with curl
- [ ] Integrate with ChatWidget
- [ ] Test in app
- [ ] Monitor costs

### Analytics (Optional)
- [ ] Choose analytics provider (PostHog/Mixpanel/Supabase)
- [ ] Install dependencies (if needed)
- [ ] Configure API keys
- [ ] Add tracking to key screens
- [ ] Test events are recorded
- [ ] Create analytics dashboard
- [ ] Set up automated reports

---

## 🔒 Security Checklist

### Authentication
- [ ] Email verification working
- [ ] Password reset working
- [ ] Deep links secure
- [ ] Session management correct
- [ ] Logout clears all data

### Database
- [ ] RLS policies enabled on all tables
- [ ] Users can only access their own data
- [ ] Admin access properly restricted
- [ ] No sensitive data exposed
- [ ] Indexes created for performance

### API Keys
- [ ] No keys committed to git
- [ ] Supabase keys properly configured
- [ ] AI API keys in Supabase secrets
- [ ] Environment variables secure

### Rate Limiting
- [ ] Client-side rate limiting active
- [ ] Consider server-side rate limiting
- [ ] Monitor for abuse
- [ ] Adjust cooldown if needed

---

## 📊 Performance Checklist

### App Performance
- [ ] App starts in < 3 seconds
- [ ] Screens load smoothly
- [ ] No memory leaks
- [ ] Images optimized
- [ ] Offline mode works

### Database Performance
- [ ] Queries optimized
- [ ] Indexes created
- [ ] No N+1 queries
- [ ] Connection pooling configured

### Monitoring
- [ ] Set up error tracking (Sentry/Bugsnag)
- [ ] Monitor API response times
- [ ] Track app crashes
- [ ] Monitor database usage
- [ ] Set up alerts

---

## 📱 Platform-Specific Checklist

### Android
- [ ] Test on multiple Android versions
- [ ] Notification icon displays correctly
- [ ] Deep linking works
- [ ] Permissions requested properly
- [ ] Back button behavior correct
- [ ] Build APK/AAB successfully

### iOS
- [ ] Test on multiple iOS versions
- [ ] Notification permissions work
- [ ] Deep linking works
- [ ] App Store guidelines followed
- [ ] Build IPA successfully

### Web (if applicable)
- [ ] Responsive design works
- [ ] PWA features enabled
- [ ] Service worker configured
- [ ] Build succeeds
- [ ] Deploy to hosting

---

## 📝 Documentation Checklist

- [ ] README.md updated
- [ ] INTEGRATIONS.md reviewed
- [ ] IMPLEMENTATION_SUMMARY.md reviewed
- [ ] QUICKSTART.md tested
- [ ] API documentation complete
- [ ] Code comments added
- [ ] Changelog updated

---

## 🎯 Go-Live Checklist

### Final Checks
- [ ] All tests passing
- [ ] No console errors
- [ ] No console warnings (critical ones)
- [ ] App version updated
- [ ] Release notes prepared
- [ ] Backup database
- [ ] Rollback plan ready

### Deployment
- [ ] Build production app
- [ ] Test production build
- [ ] Submit to App Store (iOS)
- [ ] Submit to Play Store (Android)
- [ ] Deploy web version (if applicable)
- [ ] Update DNS (if needed)

### Post-Deployment
- [ ] Monitor error rates
- [ ] Check analytics data
- [ ] Verify notifications working
- [ ] Monitor database load
- [ ] Check user feedback
- [ ] Prepare hotfix if needed

---

## 📈 Success Metrics

Track these after deployment:

### Week 1
- [ ] App installs: _____
- [ ] Active users: _____
- [ ] Bookings submitted: _____
- [ ] Notification delivery rate: _____%
- [ ] Error rate: _____%

### Week 2-4
- [ ] User retention: _____%
- [ ] Booking completion rate: _____%
- [ ] Most popular service: _____
- [ ] Average session time: _____
- [ ] Support tickets: _____

### Month 1
- [ ] Total bookings: _____
- [ ] Revenue (if applicable): $_____
- [ ] User satisfaction: _____/5
- [ ] App store rating: _____/5
- [ ] Crash-free rate: _____%

---

## 🐛 Known Issues

Document any known issues here:

1. Issue: _____
   - Impact: _____
   - Workaround: _____
   - Fix planned: _____

---

## 🔄 Rollback Plan

If something goes wrong:

1. **Database Issues**
   - Restore from backup
   - Revert migration if needed
   - Check Supabase dashboard

2. **App Issues**
   - Revert to previous version
   - Push hotfix update
   - Notify users if needed

3. **API Issues**
   - Disable AI function temporarily
   - Fall back to static responses
   - Monitor costs

---

## 📞 Emergency Contacts

- **Supabase Support:** support@supabase.io
- **Expo Support:** https://expo.dev/support
- **OpenAI Support:** https://help.openai.com
- **Team Lead:** _____
- **DevOps:** _____

---

## ✅ Sign-Off

- [ ] Developer tested: _____ (Name & Date)
- [ ] QA approved: _____ (Name & Date)
- [ ] Product owner approved: _____ (Name & Date)
- [ ] Ready for production: _____ (Name & Date)

---

**Deployment Date:** _____  
**Version:** _____  
**Build Number:** _____

---

## 🎉 Post-Launch

After successful deployment:

1. **Celebrate!** 🎊
2. Monitor for 24 hours
3. Gather user feedback
4. Plan next iteration
5. Update documentation
6. Share success metrics

---

**Good luck with your launch! 🚀**
