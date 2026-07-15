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
  AlertButton,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAllBookings, updateBookingStatus, deleteBooking, AdminBooking, BookingSortField } from '../../lib/admin';
import { subscribeToRealtimeTables } from '../../lib/realtime';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { notifyUser } from '../../lib/push';
import { exportToCSV, formatDateTime, ExportColumn } from '../../lib/export';

const STATUS_OPTIONS = ['pending', 'confirmed', 'completed', 'cancelled'];
const STATUS_COLORS: Record<string, string> = {
  pending: COLORS.warning,
  confirmed: COLORS.success,
  completed: COLORS.primary,
  cancelled: COLORS.error,
};

const SORT_OPTIONS: { label: string; field: BookingSortField }[] = [
  { label: 'Date Created', field: 'created_at' },
  { label: 'Service Date', field: 'preferred_date' },
  { label: 'Status', field: 'status' },
  { label: 'Service', field: 'service_type' },
];

export default function AdminBookings() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sortField, setSortField] = useState<BookingSortField>('created_at');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 350);

  const loadBookings = useCallback(async (targetPage: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    const result = await getAllBookings({
      status: filterStatus !== 'all' ? filterStatus : undefined,
      search: debouncedSearchQuery.trim() || undefined,
      limit: 25,
      page: targetPage,
      sortField,
      sortAsc,
    });

    setBookings((current) => append ? [...current, ...result.data] : result.data);
    setPage(targetPage);
    setHasMore(result.hasMore);
    setLoading(false);
    setLoadingMore(false);
  }, [debouncedSearchQuery, filterStatus, sortField, sortAsc]);

  const loadMoreBookings = useCallback(() => {
    if (loading || loadingMore || !hasMore) {
      return;
    }
    loadBookings(page + 1, true);
  }, [hasMore, loadBookings, loading, loadingMore, page]);

  useEffect(() => {
    loadBookings(1, false);
  }, [loadBookings]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBookings(1, false);
    setRefreshing(false);
  };

  useEffect(() => {
    return subscribeToRealtimeTables('admin-bookings-realtime', [{ table: 'bookings' }], () => loadBookings());
  }, [loadBookings]);

  const STATUS_MESSAGES: Record<string, string> = {
    confirmed: 'Your booking has been confirmed.',
    completed: 'Your booking has been marked as completed.',
    cancelled: 'Your booking has been cancelled.',
    pending: 'Your booking status has been updated to pending.',
  };

  const handleStatusChange = (
    bookingId: string,
    currentStatus: string,
    userId: string,
    serviceType: string
  ) => {
    Alert.alert(
      'Update Status',
      'Select new status:',
      (STATUS_OPTIONS.map((status) => ({
        text: status.charAt(0).toUpperCase() + status.slice(1),
        onPress: async () => {
          if (status !== currentStatus) {
            const { success, error } = await updateBookingStatus(bookingId, status);
            if (success) {
              Alert.alert('Success', 'Booking status updated');
              loadBookings();
              if (userId) {
                notifyUser(
                  userId,
                  `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
                  `${serviceType}: ${STATUS_MESSAGES[status] ?? 'Your booking status has been updated.'}`,
                  { type: 'booking_status_change', bookingId, status }
                );
              }
            } else {
              Alert.alert('Error', error || 'Failed to update status');
            }
          }
        },
      })) as AlertButton[]).concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  const handleDelete = (bookingId: string, bookingName: string) => {
    Alert.alert(
      'Delete Booking',
      `Are you sure you want to delete booking for ${bookingName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { success, error } = await deleteBooking(bookingId);
            if (success) {
              Alert.alert('Success', 'Booking deleted');
              loadBookings();
            } else {
              Alert.alert('Error', error || 'Failed to delete booking');
            }
          },
        },
      ]
    );
  };

  const handleExport = async () => {
    setExporting(true);
    const allBookings = await getAllBookings({
      status: filterStatus !== 'all' ? filterStatus : undefined,
      search: debouncedSearchQuery.trim() || undefined,
      limit: 1000,
      page: 1,
    });

    const columns: ExportColumn[] = [
      { key: 'full_name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'service_category', label: 'Category' },
      { key: 'service_type', label: 'Service' },
      { key: 'preferred_date', label: 'Date' },
      { key: 'preferred_time', label: 'Time' },
      { key: 'status', label: 'Status' },
      { key: 'additional_notes', label: 'Notes' },
      { key: 'created_at', label: 'Created', format: formatDateTime },
    ];

    const filename = `bookings_${filterStatus}_${new Date().toISOString().split('T')[0]}.csv`;
    await exportToCSV(allBookings.data, columns, filename);
    setExporting(false);
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelectedIds(bookings.map((b) => b.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setSelectionMode(false);
  };

  const handleBulkStatusUpdate = (newStatus: string) => {
    Alert.alert(
      'Bulk Update',
      `Update ${selectedIds.length} booking(s) to ${newStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async () => {
            let successCount = 0;
            for (const id of selectedIds) {
              const { success } = await updateBookingStatus(id, newStatus);
              if (success) successCount++;
            }
            Alert.alert('Complete', `Updated ${successCount} of ${selectedIds.length} bookings`);
            clearSelection();
            loadBookings();
          },
        },
      ]
    );
  };

  const handleBulkDelete = () => {
    Alert.alert(
      'Bulk Delete',
      `Delete ${selectedIds.length} booking(s)? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            let successCount = 0;
            for (const id of selectedIds) {
              const { success } = await deleteBooking(id);
              if (success) successCount++;
            }
            Alert.alert('Complete', `Deleted ${successCount} of ${selectedIds.length} bookings`);
            clearSelection();
            loadBookings();
          },
        },
      ]
    );
  };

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
        <View style={styles.topRow}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={COLORS.mediumGray} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search bookings..."
              placeholderTextColor={COLORS.mediumGray}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={handleExport}
            disabled={exporting}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Ionicons name="download-outline" size={18} color={COLORS.primary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.selectionBtn, selectionMode && styles.selectionBtnActive]}
            onPress={() => {
              setSelectionMode(!selectionMode);
              if (selectionMode) clearSelection();
            }}
          >
            <Ionicons
              name={selectionMode ? 'close' : 'checkmark-done-outline'}
              size={18}
              color={selectionMode ? COLORS.white : COLORS.primary}
            />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'all' && styles.filterChipActive]}
            onPress={() => setFilterStatus('all')}
          >
            <Text style={[styles.filterText, filterStatus === 'all' && styles.filterTextActive]}>
              All ({bookings.length})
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
                {bookings.filter((b) => b.status === status).length})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.sortRow}>
          <Ionicons name="funnel-outline" size={14} color={COLORS.textSecondary} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortScroll}>
            {SORT_OPTIONS.map((opt) => {
              const active = sortField === opt.field;
              return (
                <TouchableOpacity
                  key={opt.field}
                  style={[styles.sortChip, active && styles.sortChipActive]}
                  onPress={() => {
                    if (active) {
                      setSortAsc((prev) => !prev);
                    } else {
                      setSortField(opt.field);
                      setSortAsc(false);
                    }
                  }}
                >
                  <Text style={[styles.sortChipText, active && styles.sortChipTextActive]}>
                    {opt.label}
                  </Text>
                  {active ? (
                    <Ionicons
                      name={sortAsc ? 'arrow-up' : 'arrow-down'}
                      size={12}
                      color={COLORS.white}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {selectionMode && (
          <View style={styles.bulkActions}>
            <TouchableOpacity style={styles.bulkBtn} onPress={selectAll}>
              <Text style={styles.bulkBtnText}>Select All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bulkBtn} onPress={clearSelection}>
              <Text style={styles.bulkBtnText}>Clear ({selectedIds.length})</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkBtn, styles.bulkBtnPrimary]}
              onPress={() => handleBulkStatusUpdate('confirmed')}
              disabled={selectedIds.length === 0}
            >
              <Text style={[styles.bulkBtnText, { color: COLORS.white }]}>Confirm</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkBtn, styles.bulkBtnDanger]}
              onPress={handleBulkDelete}
              disabled={selectedIds.length === 0}
            >
              <Text style={[styles.bulkBtnText, { color: COLORS.white }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={bookings.length === 0 ? styles.emptyListContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onEndReached={loadMoreBookings}
        onEndReachedThreshold={0.4}
        renderItem={({ item: booking }) => (
            <TouchableOpacity
              key={booking.id}
              style={[
                styles.bookingCard,
                selectionMode && selectedIds.includes(booking.id) && styles.bookingCardSelected,
              ]}
              onPress={() => selectionMode && toggleSelection(booking.id)}
              activeOpacity={selectionMode ? 0.7 : 1}
              disabled={!selectionMode}
            >
              {selectionMode && (
                <View style={styles.checkbox}>
                  <Ionicons
                    name={selectedIds.includes(booking.id) ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={selectedIds.includes(booking.id) ? COLORS.primary : COLORS.mediumGray}
                  />
                </View>
              )}
              <View style={styles.bookingHeader}>
                <View style={styles.bookingUser}>
                  <Ionicons name="person-circle" size={20} color={COLORS.primary} />
                  <View style={styles.bookingUserInfo}>
                    <Text style={styles.bookingName}>{booking.full_name}</Text>
                    <Text style={styles.bookingEmail}>{booking.email}</Text>
                  </View>
                </View>
                {!selectionMode && (
                  <TouchableOpacity
                    style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[booking.status] + '20' }]}
                    onPress={() => handleStatusChange(booking.id, booking.status, booking.user_id, booking.service_type)}
                  >
                    <Text style={[styles.statusText, { color: STATUS_COLORS[booking.status] }]}>
                      {booking.status}
                    </Text>
                    <Ionicons name="chevron-down" size={12} color={STATUS_COLORS[booking.status]} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.bookingDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="briefcase-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>
                    {booking.service_category} - {booking.service_type}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.detailText}>
                    {booking.preferred_date} at {booking.preferred_time}
                  </Text>
                </View>
                {booking.phone && (
                  <View style={styles.detailRow}>
                    <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.detailText}>{booking.phone}</Text>
                  </View>
                )}
                {booking.additional_notes && (
                  <View style={styles.detailRow}>
                    <Ionicons name="document-text-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.detailText}>{booking.additional_notes}</Text>
                  </View>
                )}
              </View>

              {!selectionMode && (
                <View style={styles.bookingFooter}>
                  <Text style={styles.bookingDate}>
                    Created: {new Date(booking.created_at).toLocaleDateString('en-ZA')}
                  </Text>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(booking.id, booking.full_name)}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Bookings Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'No bookings match the selected filter'}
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
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.sm },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  exportBtn: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionBtn: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionBtnActive: { backgroundColor: COLORS.primary },
  
  filterScroll: { flexDirection: 'row' },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: SPACING.sm,
  },
  sortScroll: { flexDirection: 'row', flex: 1 },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.offWhite,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  sortChipActive: { backgroundColor: COLORS.primaryDark, borderColor: COLORS.primaryDark },
  sortChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  sortChipTextActive: { color: COLORS.white },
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
  
  bulkActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    marginTop: SPACING.sm,
  },
  bulkBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.offWhite,
    alignItems: 'center',
  },
  bulkBtnPrimary: { backgroundColor: COLORS.primary },
  bulkBtnDanger: { backgroundColor: COLORS.error },
  bulkBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  
  list: { flex: 1, padding: SPACING.md },
  emptyListContent: { flexGrow: 1 },
  footerLoader: { paddingVertical: SPACING.md, alignItems: 'center' },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.small },
  bookingCardSelected: { borderWidth: 2, borderColor: COLORS.primary },
  checkbox: { position: 'absolute', top: SPACING.sm, right: SPACING.sm, zIndex: 1 },
  
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  bookingUser: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  bookingUserInfo: { flex: 1 },
  bookingName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  bookingEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  
  bookingDetails: { gap: 6, marginBottom: SPACING.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  
  bookingFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.lightGray },
  bookingDate: { fontSize: 11, color: COLORS.textSecondary },
  deleteBtn: { padding: 4 },
  
  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
});
