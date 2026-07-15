import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAllPayments, confirmPayment } from '../../lib/admin';
import { formatCurrency, getPaymentStatusColor, getPaymentProofSignedUrl } from '../../lib/payments';
import { subscribeToRealtimeTables } from '../../lib/realtime';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { notifyUser } from '../../lib/push';

const STATUS_OPTIONS = ['pending', 'confirmed', 'completed', 'failed', 'refunded'];

export default function AdminPayments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 350);

  const loadPayments = useCallback(async (targetPage: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    const result = await getAllPayments({
      status: filterStatus !== 'all' ? filterStatus : undefined,
      search: debouncedSearchQuery.trim() || undefined,
      limit: 25,
      page: targetPage,
    });

    setPayments((current) => append ? [...current, ...result.data] : result.data);
    setPage(targetPage);
    setHasMore(result.hasMore);
    setLoading(false);
    setLoadingMore(false);
  }, [debouncedSearchQuery, filterStatus]);

  useEffect(() => {
    loadPayments(1, false);
  }, [loadPayments]);

  useEffect(() => {
    return subscribeToRealtimeTables('admin-payments-realtime', [{ table: 'payments' }], () => loadPayments());
  }, [loadPayments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPayments(1, false);
    setRefreshing(false);
  };

  const loadMorePayments = useCallback(() => {
    if (loading || loadingMore || !hasMore) {
      return;
    }
    loadPayments(page + 1, true);
  }, [hasMore, loadPayments, loading, loadingMore, page]);

  const handleConfirmPayment = (
    paymentId: string,
    reference: string,
    userId: string,
    amount: number
  ) => {
    const afterConfirm = (userId: string, amount: number, paymentId: string) => {
      loadPayments();
      if (userId) {
        notifyUser(
          userId,
          'Payment Confirmed',
          `Your payment of R${amount.toFixed(2)} (ref: ${reference}) has been confirmed.`,
          { type: 'payment_confirmed', paymentId }
        );
      }
    };

    if (Platform.OS === 'ios') {
      Alert.prompt(
        'Confirm Payment',
        `Enter transaction ID for payment ${reference} (optional):`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: async (transactionId?: string) => {
              const { success, error } = await confirmPayment(paymentId, transactionId);
              if (success) {
                Alert.alert('Success', 'Payment confirmed successfully');
                afterConfirm(userId, amount, paymentId);
              } else {
                Alert.alert('Error', error || 'Failed to confirm payment');
              }
            },
          },
        ],
        'plain-text'
      );
      return;
    }

    Alert.alert(
      'Confirm Payment',
      `Confirm payment ${reference}? Transaction ID can be added later from iOS or directly in the database.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            const { success, error } = await confirmPayment(paymentId);
            if (success) {
              Alert.alert('Success', 'Payment confirmed successfully');
              afterConfirm(userId, amount, paymentId);
            } else {
              Alert.alert('Error', error || 'Failed to confirm payment');
            }
          },
        },
      ]
    );
  };

  const handleViewProof = async (storagePath: string) => {
    const { url, error } = await getPaymentProofSignedUrl(storagePath);
    if (error || !url) {
      Alert.alert('Error', 'Could not generate proof link. Try again.');
      return;
    }
    Linking.openURL(url);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  };

  const pendingCount = payments.filter((p) => p.status === 'pending').length;

  return (
    <View style={styles.container}>
      {/* Search and Filter */}
      <View style={styles.controls}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.mediumGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search payments..."
            placeholderTextColor={COLORS.mediumGray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'all' && styles.filterChipActive]}
            onPress={() => setFilterStatus('all')}
          >
            <Text style={[styles.filterText, filterStatus === 'all' && styles.filterTextActive]}>
              All ({payments.length})
            </Text>
          </TouchableOpacity>
          {STATUS_OPTIONS.map((status) => (
            <TouchableOpacity
              key={status}
              style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
              onPress={() => setFilterStatus(status)}
            >
              <Text style={[styles.filterText, filterStatus === status && styles.filterTextActive]}>
                {status.charAt(0).toUpperCase() + status.slice(1)} (
                {payments.filter((p) => p.status === status).length})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Payments List */}
      <FlatList
        data={payments}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={payments.length === 0 ? styles.emptyListContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onEndReached={loadMorePayments}
        onEndReachedThreshold={0.4}
        renderItem={({ item: payment }) => (
            <View key={payment.id} style={styles.paymentCard}>
              <View style={styles.paymentHeader}>
                <View style={styles.paymentUser}>
                  <Ionicons name="person-circle" size={20} color={COLORS.primary} />
                  <View style={styles.paymentUserInfo}>
                    <Text style={styles.paymentName}>{payment.full_name || 'Unknown'}</Text>
                    <Text style={styles.paymentEmail}>{payment.email}</Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getPaymentStatusColor(payment.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: getPaymentStatusColor(payment.status) }]}>
                    {payment.status}
                  </Text>
                </View>
              </View>

              <View style={styles.paymentAmount}>
                <Text style={styles.amountLabel}>Amount</Text>
                <Text style={styles.amountValue}>{formatCurrency(payment.amount, payment.currency)}</Text>
              </View>

              <View style={styles.paymentDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="receipt-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>Ref: {payment.payment_reference}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="briefcase-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>{payment.service_type}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="wallet-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>{payment.payment_method?.toUpperCase()}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>
                    {new Date(payment.created_at).toLocaleDateString('en-ZA')}
                  </Text>
                </View>
                {payment.transaction_id && (
                  <View style={styles.detailRow}>
                    <Ionicons name="key-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.detailText}>TXN: {payment.transaction_id}</Text>
                  </View>
                )}
              </View>

              {payment.payment_proof_url ? (
                <View style={styles.proofRow}>
                  <View style={styles.proofBadge}>
                    <Ionicons name="document-attach" size={14} color={COLORS.success} />
                    <Text style={styles.proofBadgeText}>Proof Uploaded</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.proofViewBtn}
                    onPress={() => handleViewProof(payment.payment_proof_url)}
                  >
                    <Ionicons name="eye-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.proofViewBtnText}>View</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.proofRow}>
                  <View style={[styles.proofBadge, styles.proofBadgeMissing]}>
                    <Ionicons name="document-outline" size={14} color={COLORS.mediumGray} />
                    <Text style={[styles.proofBadgeText, { color: COLORS.mediumGray }]}>No Proof Yet</Text>
                  </View>
                </View>
              )}

              {payment.status === 'pending' && (
                <TouchableOpacity
                  style={styles.confirmBtn}
                  onPress={() => handleConfirmPayment(payment.id, payment.payment_reference, payment.user_id, payment.amount)}
                >
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
                  <Text style={styles.confirmBtnText}>Confirm Payment</Text>
                </TouchableOpacity>
              )}
            </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="card-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Payments Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'No payments match the selected filter'}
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

      {/* Pending Alert */}
      {pendingCount > 0 && (
        <View style={styles.pendingAlert}>
          <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
          <Text style={styles.pendingAlertText}>
            {pendingCount} payment{pendingCount > 1 ? 's' : ''} awaiting confirmation
          </Text>
        </View>
      )}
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
    marginBottom: SPACING.sm,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  
  filterScroll: { flexDirection: 'row' },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.offWhite,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  filterTextActive: { color: COLORS.white },
  
  list: { flex: 1, padding: SPACING.md },
  emptyListContent: { flexGrow: 1 },
  footerLoader: { paddingVertical: SPACING.md, alignItems: 'center' },
  paymentCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.small },
  
  paymentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  paymentUser: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  paymentUserInfo: { flex: 1 },
  paymentName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  paymentEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: BORDER_RADIUS.full },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  
  paymentAmount: { backgroundColor: COLORS.primary + '10', borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm },
  amountLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  amountValue: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  
  paymentDetails: { gap: 6, marginBottom: SPACING.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.success,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
    marginTop: SPACING.sm,
  },
  confirmBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  
  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
  
  pendingAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.warning + '40',
  },
  pendingAlertText: { fontSize: 13, fontWeight: '600', color: COLORS.warning, flex: 1 },

  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  proofBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.success + '18',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
  },
  proofBadgeMissing: { backgroundColor: COLORS.lightGray },
  proofBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  proofViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  proofViewBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
});
