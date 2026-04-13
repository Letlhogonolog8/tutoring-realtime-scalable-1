import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import { checkIsAdmin } from '../lib/admin';
import { COLORS } from '../lib/theme';

export default function AppEntry() {
  const router = useRouter();
  const { user, loading } = useAuth();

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

      const isAdmin = await checkIsAdmin();
      if (cancelled) {
        return;
      }

      if (isAdmin) {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/(tabs)/profile');
      }
    };

    resolveEntryRoute();

    return () => {
      cancelled = true;
    };
  }, [loading, router, user]);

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
