import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, RefreshControl, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAdminStats, getPopularServices, getRecentActivity, AdminStats, PopularService, RecentActivity } from '../../lib/admin';
import { formatCurrency } from '../../lib/payments';
import { subscribeToRealtimeTables } from '../../lib/realtime';

interface ExtendedStats extends AdminStats {
  extra: {
    total_clients: number;
    active_tutors: number;
    unread_messages: number;
    revenue_prev_30_days: number;
    bookings_prev_30_days: number;
  };
}

export default function AdminOverview() {
  const [stats, setStats] = useState<ExtendedStats | null>(null);
  const [popularServices, setPopularServices] = useState<PopularService[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [statsData, servicesData, activityData] = await Promise.all([
      getAdminStats(),
      getPopularServices(),
      getRecentActivity(),
    ]);
    setStats(statsData as ExtendedStats | null);
    setPopularServices(servicesData);
    setRecentActivity(activityData.slice(0, 10));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    return subscribeToRealtimeTables(
      'admin-overview-realtime',
      [
        { table: 'bookings' },
        { table: 'payments' },
        { table: 'contact_messages' },
        { table: 'tutors' },
      ],
      loadData
    );
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'booking': return 'calendar';
      case 'payment': return 'card';
      case 'message': return 'mail';
      default: return 'ellipse';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return COLORS.warning;
      case 'confirmed': return COLORS.success;
      case 'completed': return COLORS.primary;
      case 'cancelled': case 'failed': return COLORS.error;
      case 'read': return COLORS.success;
      case 'unread': return COLORS.warning;
      default: return COLORS.mediumGray;
    }
  };

  const revenueLast30 = stats?.revenue.last_30_days ?? 0;
  const revenuePrev30 = (stats as any)?.extra?.revenue_prev_30_days ?? 0;
  const revenueGrowth = revenuePrev30 > 0
    ? Math.round(((revenueLast30 - revenuePrev30) / revenuePrev30) * 100)
    : null;

  const bookingsLast30 = stats?.bookings.last_30_days ?? 0;
  const bookingsPrev30 = (stats as any)?.extra?.bookings_prev_30_days ?? 0;
  const bookingsGrowth = bookingsPrev30 > 0
    ? Math.round(((bookingsLast30 - bookingsPrev30) / bookingsPrev30) * 100)
    : null;

  const activeTutors = (stats as any)?.extra?.active_tutors ?? 0;
  const unreadMessages = (stats as any)?.extra?.unread_messages ?? 0;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <View style={styles.content}>

        {/* Primary Stats Row */}
        <View style={styles.statsGrid}>
          <StatCard
            icon="calendar"
            color={COLORS.primary}
            value={String(stats?.bookings.total || 0)}
            label="Total Bookings"
            sub={`${stats?.bookings.last_7_days || 0} this week`}
            growth={bookingsGrowth}
          />
          <StatCard
            icon="cash"
            color={COLORS.success}
            value={formatCurrency(stats?.revenue.total || 0)}
            label="Total Revenue"
            sub={`${formatCurrency(revenueLast30)} this month`}
            growth={revenueGrowth}
          />
          <StatCard
            icon="time"
            color={COLORS.warning}
            value={String(stats?.bookings.pending || 0)}
            label="Pending"
            sub="Awaiting confirmation"
          />
          <StatCard
            icon="people"
            color={COLORS.accent}
            value={String((stats as any)?.extra?.total_clients ?? stats?.bookings.unique_clients ?? 0)}
            label="Clients"
            sub="Registered users"
          />
          <StatCard
            icon="school"
            color="#7C3AED"
            value={String(activeTutors)}
            label="Active Tutors"
            sub="On the platform"
          />
          <StatCard
            icon="mail-unread"
            color={unreadMessages > 0 ? COLORS.error : COLORS.mediumGray}
            value={String(unreadMessages)}
            label="Unread Messages"
            sub={unreadMessages > 0 ? 'Need response' : 'All caught up'}
          />
        </View>

        {/* 30-Day Revenue Trend */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monthly Revenue Trend</Text>
          <View style={styles.card}>
            <View style={styles.trendRow}>
              <View style={styles.trendBlock}>
                <Text style={styles.trendPeriod}>This Month</Text>
                <Text style={styles.trendValue}>{formatCurrency(revenueLast30)}</Text>
              </View>
              <View style={styles.trendArrow}>
                {revenueGrowth !== null ? (
                  <View style={[styles.growthBadge, { backgroundColor: revenueGrowth >= 0 ? COLORS.success + '20' : COLORS.error + '20' }]}>
                    <Ionicons
                      name={revenueGrowth >= 0 ? 'trending-up' : 'trending-down'}
                      size={16}
                      color={revenueGrowth >= 0 ? COLORS.success : COLORS.error}
                    />
                    <Text style={[styles.growthText, { color: revenueGrowth >= 0 ? COLORS.success : COLORS.error }]}>
                      {revenueGrowth >= 0 ? '+' : ''}{revenueGrowth}%
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.noDataText}>No prior data</Text>
                )}
              </View>
              <View style={[styles.trendBlock, styles.trendBlockRight]}>
                <Text style={styles.trendPeriod}>Last Month</Text>
                <Text style={[styles.trendValue, styles.trendValueMuted]}>{formatCurrency(revenuePrev30)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Revenue Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Revenue Breakdown</Text>
          <View style={styles.card}>
            <RevenueRow label="Pending" color={COLORS.warning} value={stats?.revenue.pending || 0} />
            <RevenueRow label="Confirmed" color={COLORS.success} value={stats?.revenue.confirmed || 0} />
            <RevenueRow label="Completed" color={COLORS.primary} value={stats?.revenue.completed || 0} />
            <View style={styles.revenueDivider} />
            <View style={styles.revenueRow}>
              <Text style={styles.revenueTotalLabel}>Average Payment</Text>
              <Text style={styles.revenueTotalValue}>{formatCurrency(stats?.revenue.average || 0)}</Text>
            </View>
          </View>
        </View>

        {/* Booking Status Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Status</Text>
          <View style={styles.card}>
            <View style={styles.bookingStatusGrid}>
              <BookingStatusItem label="Confirmed" count={stats?.bookings.confirmed || 0} color={COLORS.success} />
              <BookingStatusItem label="Pending" count={stats?.bookings.pending || 0} color={COLORS.warning} />
              <BookingStatusItem label="Completed" count={stats?.bookings.completed || 0} color={COLORS.primary} />
              <BookingStatusItem label="Cancelled" count={stats?.bookings.cancelled || 0} color={COLORS.error} />
            </View>
          </View>
        </View>

        {/* Popular Services */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popular Services</Text>
          <View style={styles.card}>
            {popularServices.length > 0 ? (
              popularServices.slice(0, 5).map((service, index) => (
                <View key={index} style={styles.serviceRow}>
                  <View style={styles.serviceRank}>
                    <Text style={styles.serviceRankText}>{index + 1}</Text>
                  </View>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{service.service_type}</Text>
                    <Text style={styles.serviceCategory}>{service.service_category}</Text>
                  </View>
                  <View style={styles.serviceStats}>
                    <Text style={styles.serviceCount}>{service.booking_count}</Text>
                    <Text style={styles.serviceLabel}>bookings</Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No services data yet</Text>
            )}
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.card}>
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <View key={index} style={styles.activityRow}>
                  <View style={[styles.activityIcon, { backgroundColor: getStatusColor(activity.status) + '20' }]}>
                    <Ionicons name={getActivityIcon(activity.activity_type) as any} size={16} color={getStatusColor(activity.status)} />
                  </View>
                  <View style={styles.activityInfo}>
                    <Text style={styles.activityDescription}>{activity.description}</Text>
                    <Text style={styles.activityUser}>{activity.user_name || activity.user_email}</Text>
                    <Text style={styles.activityTime}>
                      {new Date(activity.created_at).toLocaleDateString('en-ZA', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View style={[styles.activityStatus, { backgroundColor: getStatusColor(activity.status) + '20' }]}>
                    <Text style={[styles.activityStatusText, { color: getStatusColor(activity.status) }]}>
                      {activity.status}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No recent activity</Text>
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function StatCard({
  icon, color, value, label, sub, growth,
}: {
  icon: string;
  color: string;
  value: string;
  label: string;
  sub: string;
  growth?: number | null;
}) {
  return (
    <View style={[statStyles.card, { backgroundColor: color + '12' }]}>
      <View style={statStyles.iconRow}>
        <Ionicons name={icon as any} size={22} color={color} />
        {growth !== null && growth !== undefined && (
          <View style={[statStyles.growthPill, { backgroundColor: growth >= 0 ? COLORS.success + '20' : COLORS.error + '20' }]}>
            <Ionicons name={growth >= 0 ? 'arrow-up' : 'arrow-down'} size={10} color={growth >= 0 ? COLORS.success : COLORS.error} />
            <Text style={[statStyles.growthNum, { color: growth >= 0 ? COLORS.success : COLORS.error }]}>
              {Math.abs(growth)}%
            </Text>
          </View>
        )}
      </View>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
      <Text style={statStyles.sub}>{sub}</Text>
    </View>
  );
}

function RevenueRow({ label, color, value }: { label: string; color: string; value: number }) {
  return (
    <View style={styles.revenueRow}>
      <View style={styles.revenueLabel}>
        <View style={[styles.revenueDot, { backgroundColor: color }]} />
        <Text style={styles.revenueText}>{label}</Text>
      </View>
      <Text style={styles.revenueValue}>{formatCurrency(value)}</Text>
    </View>
  );
}

function BookingStatusItem({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <View style={bsStyles.item}>
      <Text style={[bsStyles.count, { color }]}>{count}</Text>
      <Text style={bsStyles.label}>{label}</Text>
    </View>
  );
}

const bsStyles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  count: { fontSize: 22, fontWeight: '900' },
  label: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.small,
  },
  iconRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  growthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    gap: 2,
  },
  growthNum: { fontSize: 10, fontWeight: '700' },
  value: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, marginTop: 8 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 4 },
  sub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  content: { padding: SPACING.lg },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.lg },

  section: { marginBottom: SPACING.lg },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  card: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.small },

  trendRow: { flexDirection: 'row', alignItems: 'center' },
  trendBlock: { flex: 1 },
  trendBlockRight: { alignItems: 'flex-end' },
  trendPeriod: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  trendValue: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  trendValueMuted: { color: COLORS.textSecondary, fontWeight: '600' },
  trendArrow: { alignItems: 'center', paddingHorizontal: 12 },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  growthText: { fontSize: 13, fontWeight: '800' },
  noDataText: { fontSize: 11, color: COLORS.textSecondary },

  bookingStatusGrid: { flexDirection: 'row', justifyContent: 'space-around' },

  revenueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  revenueLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  revenueDot: { width: 8, height: 8, borderRadius: 4 },
  revenueText: { fontSize: 14, color: COLORS.textSecondary },
  revenueValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  revenueDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 8 },
  revenueTotalLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  revenueTotalValue: { fontSize: 16, fontWeight: '900', color: COLORS.primary },

  serviceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  serviceRank: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary + '20', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  serviceRankText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  serviceInfo: { flex: 1 },
  serviceName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  serviceCategory: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  serviceStats: { alignItems: 'flex-end' },
  serviceCount: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  serviceLabel: { fontSize: 11, color: COLORS.textSecondary },

  activityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  activityIcon: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  activityInfo: { flex: 1 },
  activityDescription: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  activityUser: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  activityTime: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  activityStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: BORDER_RADIUS.sm },
  activityStatusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },

  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: SPACING.lg },
});
