import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../lib/payments';

interface DashboardStats {
  pendingBookings: number;
  confirmedBookings: number;
  pendingPaymentTotal: number;
  documentsCount: number;
}

interface UserDashboardProps {
  refreshTick?: number;
}

export default function UserDashboard({ refreshTick = 0 }: UserDashboardProps) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [bookingsRes, paymentsRes, docsRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('status')
          .eq('user_id', user.id)
          .is('deleted_at', null)
          .in('status', ['pending', 'confirmed']),
        supabase
          .from('payments')
          .select('amount')
          .eq('user_id', user.id)
          .eq('status', 'pending'),
        supabase
          .from('documents')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('status', 'active'),
      ]);

      const bookings = bookingsRes.data || [];
      const payments = paymentsRes.data || [];

      setStats({
        pendingBookings: bookings.filter((b) => b.status === 'pending').length,
        confirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
        pendingPaymentTotal: payments.reduce((sum, p) => sum + (p.amount || 0), 0),
        documentsCount: docsRes.count || 0,
      });
    } catch {
      // silent fail
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats, refreshTick]);

  const firstName =
    profile?.full_name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'there';

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={COLORS.primary} size="small" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.greetingRow}>
        <Text style={styles.greeting}>
          Hello, <Text style={styles.greetingName}>{firstName}</Text> 👋
        </Text>
        <Text style={styles.greetingSubtitle}>Here's your activity summary</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { borderTopColor: COLORS.warning }]}>
          <View style={[styles.statIconWrap, { backgroundColor: COLORS.warning + '18' }]}>
            <Ionicons name="time-outline" size={22} color={COLORS.warning} />
          </View>
          <Text style={styles.statValue}>{stats?.pendingBookings ?? 0}</Text>
          <Text style={styles.statLabel}>Pending{'\n'}Bookings</Text>
        </View>

        <View style={[styles.statCard, { borderTopColor: COLORS.success }]}>
          <View style={[styles.statIconWrap, { backgroundColor: COLORS.success + '18' }]}>
            <Ionicons name="checkmark-circle-outline" size={22} color={COLORS.success} />
          </View>
          <Text style={styles.statValue}>{stats?.confirmedBookings ?? 0}</Text>
          <Text style={styles.statLabel}>Confirmed{'\n'}Bookings</Text>
        </View>

        <View style={[styles.statCard, { borderTopColor: COLORS.error }]}>
          <View style={[styles.statIconWrap, { backgroundColor: COLORS.error + '18' }]}>
            <Ionicons name="card-outline" size={22} color={COLORS.error} />
          </View>
          <Text style={styles.statValue}>
            {stats ? formatCurrency(stats.pendingPaymentTotal) : 'R0'}
          </Text>
          <Text style={styles.statLabel}>Pending{'\n'}Payments</Text>
        </View>

        <View style={[styles.statCard, { borderTopColor: COLORS.primary }]}>
          <View style={[styles.statIconWrap, { backgroundColor: COLORS.primary + '18' }]}>
            <Ionicons name="folder-outline" size={22} color={COLORS.primary} />
          </View>
          <Text style={styles.statValue}>{stats?.documentsCount ?? 0}</Text>
          <Text style={styles.statLabel}>Uploaded{'\n'}Documents</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(tabs)/booking')}
          activeOpacity={0.8}
        >
          <Ionicons name="calendar-outline" size={18} color={COLORS.white} />
          <Text style={styles.actionBtnText}>Book a Service</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnOutline]}
          onPress={() => router.push('/(tabs)/contact')}
          activeOpacity={0.8}
        >
          <Ionicons name="chatbubble-outline" size={18} color={COLORS.primary} />
          <Text style={[styles.actionBtnText, { color: COLORS.primary }]}>Contact Us</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  container: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  greetingRow: {
    marginBottom: SPACING.md,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  greetingName: {
    color: COLORS.primary,
  },
  greetingSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    minWidth: '44%',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderTopWidth: 3,
    alignItems: 'flex-start',
  },
  statIconWrap: {
    width: 38,
    height: 38,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: BORDER_RADIUS.md,
    gap: 7,
  },
  actionBtnOutline: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  actionBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
