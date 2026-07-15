import React, { useEffect, useRef } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../lib/auth';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { isExpoGo } from '../lib/notifications';
import { initSentry } from '../lib/sentry';
import OfflineBanner from '../components/OfflineBanner';

if (typeof globalThis.fetch === 'undefined') {
  // @ts-ignore
  globalThis.fetch = fetch;
}

initSentry();

function NotificationHandler() {
  const router = useRouter();
  const responseListenerRef = useRef<any>(null);
  const foregroundListenerRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        if (isExpoGo()) return;
        const Notifications = await import('expo-notifications');

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
          }),
        });

        foregroundListenerRef.current =
          Notifications.addNotificationReceivedListener(() => {});

        responseListenerRef.current =
          Notifications.addNotificationResponseReceivedListener((response) => {
            if (!mounted) return;
            const data = response.notification.request.content.data as Record<string, any>;
            const type = data?.type as string | undefined;

            if (type === 'new_booking' || type === 'booking_status_change') {
              router.push('/(tabs)/profile');
            } else if (type === 'payment_confirmed') {
              router.push('/(tabs)/profile');
            } else if (type === 'new_contact' || type === 'new_payment_proof') {
              router.push('/admin/dashboard');
            }
          });
      } catch {
        // expo-notifications not available (Expo Go / web)
      }
    })();

    return () => {
      mounted = false;
      foregroundListenerRef.current?.remove?.();
      responseListenerRef.current?.remove?.();
    };
  }, [router]);

  return null;
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StatusBar style="light" />
        <OfflineBanner />
        <NotificationHandler />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="checkout" options={{ headerShown: false }} />
          <Stack.Screen name="admin/dashboard" options={{ headerShown: false }} />
          <Stack.Screen name="tutor/dashboard" options={{ headerShown: false }} />
          <Stack.Screen name="auth/reset-password" options={{ headerShown: false }} />
        </Stack>
      </AuthProvider>
    </ErrorBoundary>
  );
}
