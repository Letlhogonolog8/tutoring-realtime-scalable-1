# Production Checklist

## Crash and Error Monitoring

- Create a Sentry project for the mobile app
- Add `EXPO_PUBLIC_SENTRY_DSN` to `.env`
- Install and configure `@sentry/react-native`
- Verify one handled and one unhandled error reaches Sentry

## Release Build Testing

### Android

- Run `npm run build:android:preview`
- Install the internal build on at least 2 physical devices
- Verify auth, bookings, payments, document upload, admin dashboard

### iOS

- Register devices with `eas device:create`
- Run `npm run build:ios:preview`
- Install the internal build on at least 1 physical iPhone and 1 iPad if supported
- Verify auth, bookings, payments, document upload, admin dashboard

## Push Notification Verification

- Use a development/preview build, not Expo Go
- Sign in and verify a row appears in `public.push_tokens`
- Confirm `notification_preferences` exists for the user
- Trigger a booking/payment update and confirm the app receives the notification

## Final RLS Validation

Run these checks in Supabase SQL Editor while signed in with a non-admin account:

- Non-admin cannot select all rows from `bookings`
- Non-admin cannot select all rows from `payments`
- Non-admin cannot select from admin analytics views unless intended
- Non-admin cannot update another user's documents or payments
- Non-admin cannot read another user's storage objects in `documents`

## Load and Performance Testing

- Seed at least:
  - 500 bookings
  - 500 payments
  - 200 contact messages
  - 200 documents
- Open each admin list and verify:
  - initial load time
  - search responsiveness
  - filter responsiveness
  - refresh behavior
  - no crashes or UI hangs
