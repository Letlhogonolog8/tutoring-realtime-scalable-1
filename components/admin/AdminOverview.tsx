import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, RefreshControl, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAdminStats, getPopularServices, getRecentActivity, AdminStats, PopularService, RecentActivity } from '../../lib/admin';
import { formatCurrency } from '../../lib/payments';
import { subscribeToRealtimeTables } from '../../lib/realtime';

export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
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
    setStats(statsData);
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

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <View style={styles.content}>
        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: COLORS.primary + '15' }]}>
            <Ionicons name="calendar" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{stats?.bookings.total || 0}</Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
            <Text style={styles.statSubtext}>
              {stats?.bookings.last_7_days || 0} this week
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: COLORS.success + '15' }]}>
            <Ionicons name="cash" size={24} color={COLORS.success} />
            <Text style={styles.statValue}>{formatCurrency(stats?.revenue.total || 0)}</Text>
            <Text style={styles.statLabel}>Total Revenue</Text>
            <Text style={styles.statSubtext}>
              {formatCurrency(stats?.revenue.last_7_days || 0)} this week
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: COLORS.warning + '15' }]}>
            <Ionicons name="time" size={24} color={COLORS.warning} />
            <Text style={styles.statValue}>{stats?.bookings.pending || 0}</Text>
            <Text style={styles.statLabel}>Pending</Text>
            <Text style={styles.statSubtext}>Awaiting confirmation</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: COLORS.accent + '15' }]}>
            <Ionicons name="people" size={24} color={COLORS.accent} />
            <Text style={styles.statValue}>{stats?.bookings.unique_clients || 0}</Text>
            <Text style={styles.statLabel}>Clients</Text>
            <Text style={styles.statSubtext}>Unique customers</Text>
          </View>
        </View>

        {/* Revenue Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Revenue Breakdown</Text>
          <View style={styles.card}>
            <View style={styles.revenueRow}>
              <View style={styles.revenueLabel}>
                <View style={[styles.revenueDot, { backgroundColor: COLORS.warning }]} />
                <Text style={styles.revenueText}>Pending</Text>
              </View>
              <Text style={styles.revenueValue}>{formatCurrency(stats?.revenue.pending || 0)}</Text>
            </View>
            <View style={styles.revenueRow}>
              <View style={styles.revenueLabel}>
                <View style={[styles.revenueDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.revenueText}>Confirmed</Text>
              </View>
              <Text style={styles.revenueValue}>{formatCurrency(stats?.revenue.confirmed || 0)}</Text>
            </View>
            <View style={styles.revenueRow}>
              <View style={styles.revenueLabel}>
                <View style={[styles.revenueDot, { backgroundColor: COLORS.primary }]} />
                <Text style={styles.revenueText}>Completed</Text>
              </View>
              <Text style={styles.revenueValue}>{formatCurrency(stats?.revenue.completed || 0)}</Text>
            </View>
            <View style={styles.revenueDivider} />
            <View style={styles.revenueRow}>
              <Text style={styles.revenueTotalLabel}>Average Payment</Text>
              <Text style={styles.revenueTotalValue}>{formatCurrency(stats?.revenue.average || 0)}</Text>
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  content: { padding: SPACING.lg },
  
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.lg },
  statCard: {
    flex: 1,
    minWidth: '47%',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.small,
  },
  statValue: { fontSize: 24, fontWeight: '900', color: COLORS.textPrimary, marginTop: 8 },
  statLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 4 },
  statSubtext: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  
  section: { marginBottom: SPACING.lg },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  card: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.small },
  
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
