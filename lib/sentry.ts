import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

const dsn =
  process.env.EXPO_PUBLIC_SENTRY_DSN ||
  (Constants.expoConfig?.extra?.sentryDsn as string | undefined) ||
  '';

export function initSentry() {
  if (!dsn) {
    if (__DEV__) {
      console.warn('[Sentry] EXPO_PUBLIC_SENTRY_DSN not set — error monitoring disabled.');
    }
    return;
  }

  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : 'production',
    debug: false,
    tracesSampleRate: __DEV__ ? 0 : 0.2,
    enableNativeFramesTracking: !__DEV__,
    enableAutoPerformanceTracing: !__DEV__,
  });
}

export function captureError(error: unknown, context?: Record<string, any>) {
  if (!dsn) return;
  Sentry.withScope((scope) => {
    if (context) {
      scope.setExtras(context);
    }
    Sentry.captureException(error);
  });
}

export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info') {
  if (!dsn) return;
  Sentry.captureMessage(message, level);
}

export function setSentryUser(id: string, email?: string) {
  if (!dsn) return;
  Sentry.setUser({ id, email });
}

export function clearSentryUser() {
  if (!dsn) return;
  Sentry.setUser(null);
}

export { Sentry };
