import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getClientActivity, ClientActivity } from '../../lib/admin';
import { formatCurrency } from '../../lib/payments';
import { subscribeToRealtimeTables } from '../../lib/realtime';
import { useDebouncedValue } from '../../lib/useDebouncedValue';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function clientIsActive(client: ClientActivity): boolean {
  if (!client.last_booking_date) return false;
  return Date.now() - new Date(client.last_booking_date).getTime() < THIRTY_DAYS_MS;
}

export default function AdminClients() {
  const [clients, setClients] = useState<ClientActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [summaryRevenue, setSummaryRevenue] = useState(0);
  const [summaryBookings, setSummaryBookings] = useState(0);

  const debouncedSearch = useDebouncedValue(searchQuery, 350);
  const clientsRef = useRef<ClientActivity[]>([]);

  const loadClients = useCallback(async (targetPage = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    const result = await getClientActivity({
      search: debouncedSearch.trim() || undefined,
      limit: 25,
      page: targetPage,
    });

    if (append) {
      const merged = [...clientsRef.current, ...result.data];
      clientsRef.current = merged;
      setClients(merged);
    } else {
      clientsRef.current = result.data;
      setClients(result.data);
      setSummaryRevenue(result.data.reduce((s, c) => s + c.total_spent, 0));
      setSummaryBookings(result.data.reduce((s, c) => s + c.total_bookings, 0));
    }

    setPage(targetPage);
    setHasMore(result.hasMore);
    setTotalCount(result.total);
    setLoading(false);
    setLoadingMore(false);
  }, [debouncedSearch]);

  useEffect(() => {
    loadClients(1, false);
  }, [loadClients]);

  useEffect(() => {
    return subscribeToRealtimeTables(
      'admin-clients-realtime',
      [
        { table: 'profiles' },
        { table: 'bookings' },
        { table: 'payments' },
      ],
      () => loadClients(1, false)
    );
  }, [loadClients]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadClients(1, false);
    setRefreshing(false);
  };

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    loadClients(page + 1, true);
  }, [hasMore, loading, loadingMore, loadClients, page]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.mediumGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search clients..."
            placeholderTextColor={COLORS.mediumGray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{totalCount}</Text>
            <Text style={styles.summaryLabel}>Total Clients</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{summaryBookings}</Text>
            <Text style={styles.summaryLabel}>Total Bookings</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{formatCurrency(summaryRevenue)}</Text>
            <Text style={styles.summaryLabel}>Revenue (page)</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={clients}
        keyExtractor={(item) => item.client_id}
        style={styles.list}
        contentContainerStyle={clients.length === 0 ? styles.emptyListContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        renderItem={({ item: client }) => {
          const active = clientIsActive(client);
          return (
            <View style={styles.clientCard}>
              <View style={styles.clientHeader}>
                <View style={[styles.clientAvatar, { backgroundColor: active ? COLORS.primary : COLORS.mediumGray }]}>
                  <Text style={styles.clientAvatarText}>
                    {client.full_name?.charAt(0).toUpperCase() || '?'}
                  </Text>
                </View>
                <View style={styles.clientInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.clientName} numberOfLines={1}>{client.full_name || 'Unknown'}</Text>
                    <View style={[styles.activityBadge, active ? styles.activeBadge : styles.inactiveBadge]}>
                      <View style={[styles.activityDot, { backgroundColor: active ? COLORS.success : COLORS.mediumGray }]} />
                      <Text style={[styles.activityText, { color: active ? COLORS.success : COLORS.mediumGray }]}>
                        {active ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.clientEmail}>{client.email}</Text>
                  {client.phone ? <Text style={styles.clientPhone}>{client.phone}</Text> : null}
                </View>
              </View>

              <View style={styles.clientStats}>
                <View style={styles.statItem}>
                  <Ionicons name="calendar" size={16} color={COLORS.primary} />
                  <View style={styles.statInfo}>
                    <Text style={styles.statValue}>{client.total_bookings}</Text>
                    <Text style={styles.statLabel}>Bookings</Text>
                  </View>
                </View>

                <View style={styles.statItem}>
                  <Ionicons name="card" size={16} color={COLORS.success} />
                  <View style={styles.statInfo}>
                    <Text style={styles.statValue}>{client.total_payments}</Text>
                    <Text style={styles.statLabel}>Payments</Text>
                  </View>
                </View>

                <View style={styles.statItem}>
                  <Ionicons name="cash" size={16} color={COLORS.accent} />
                  <View style={styles.statInfo}>
                    <Text style={styles.statValue}>{formatCurrency(client.total_spent)}</Text>
                    <Text style={styles.statLabel}>Spent</Text>
                  </View>
                </View>
              </View>

              <View style={styles.clientFooter}>
                <View style={styles.footerItem}>
                  <Text style={styles.footerLabel}>Registered</Text>
                  <Text style={styles.footerValue}>
                    {new Date(client.registered_at).toLocaleDateString('en-ZA', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
                <View style={styles.footerItem}>
                  <Text style={styles.footerLabel}>Last Booking</Text>
                  <Text style={styles.footerValue}>
                    {client.last_booking_date
                      ? new Date(client.last_booking_date).toLocaleDateString('en-ZA', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </Text>
                </View>
                <View style={styles.footerItem}>
                  <Text style={styles.footerLabel}>Last Payment</Text>
                  <Text style={styles.footerValue}>
                    {client.last_payment_date
                      ? new Date(client.last_payment_date).toLocaleDateString('en-ZA', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Clients Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'No clients registered yet'}
            </Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },

  controls: { backgroundColor: COLORS.white, padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.md,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  summaryDivider: { width: 1, height: 32, backgroundColor: COLORS.lightGray },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  summaryLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },

  list: { flex: 1, padding: SPACING.md },
  emptyListContent: { flexGrow: 1 },
  footerLoader: { paddingVertical: SPACING.md, alignItems: 'center' },

  clientCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },

  clientHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.md, gap: 12 },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  clientAvatarText: { fontSize: 20, fontWeight: '900', color: COLORS.white },
  clientInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 },
  clientName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, flexShrink: 1 },
  activityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  activeBadge: { backgroundColor: COLORS.success + '18' },
  inactiveBadge: { backgroundColor: COLORS.lightGray },
  activityDot: { width: 6, height: 6, borderRadius: 3 },
  activityText: { fontSize: 11, fontWeight: '600' },
  clientEmail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  clientPhone: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },

  clientStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.lightGray,
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statInfo: { alignItems: 'flex-start' },
  statValue: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  statLabel: { fontSize: 11, color: COLORS.textSecondary },

  clientFooter: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: SPACING.md },
  footerItem: { alignItems: 'flex-start' },
  footerLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 2 },
  footerValue: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },

  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
});
