import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import { getUserRole } from '../lib/admin';
import { COLORS } from '../lib/theme';

export default function AppEntry() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    let cancelled = false;

    const resolveEntryRoute = async () => {
      if (loading) {
        return;
      }

      if (!user) {
        router.replace('/auth');
        return;
      }

      if (profile?.must_change_password) {
        router.replace('/auth/reset-password');
        return;
      }

      const role = await getUserRole();
      if (cancelled) {
        return;
      }

      if (role === 'admin') {
        router.replace('/admin/dashboard');
      } else if (role === 'tutor') {
        router.replace('/tutor/dashboard');
      } else {
        router.replace('/(tabs)');
      }
    };

    resolveEntryRoute();

    return () => {
      cancelled = true;
    };
  }, [loading, profile?.must_change_password, router, user]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
  },
});
