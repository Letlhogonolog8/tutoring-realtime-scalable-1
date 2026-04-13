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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAllMessages, markMessageAsRead, deleteMessage, AdminMessage } from '../../lib/admin';
import { subscribeToRealtimeTables } from '../../lib/realtime';
import { useDebouncedValue } from '../../lib/useDebouncedValue';

export default function AdminMessages() {
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 350);

  const loadMessages = useCallback(async (targetPage: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    const result = await getAllMessages({
      status: filterStatus !== 'all' ? filterStatus : undefined,
      search: debouncedSearchQuery.trim() || undefined,
      limit: 25,
      page: targetPage,
    });

    setMessages((current) => append ? [...current, ...result.data] : result.data);
    setPage(targetPage);
    setHasMore(result.hasMore);
    setLoading(false);
    setLoadingMore(false);
  }, [debouncedSearchQuery, filterStatus]);

  useEffect(() => {
    loadMessages(1, false);
  }, [loadMessages]);

  useEffect(() => {
    return subscribeToRealtimeTables('admin-messages-realtime', [{ table: 'contact_messages' }], () => loadMessages());
  }, [loadMessages]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMessages(1, false);
    setRefreshing(false);
  };

  const loadMoreMessages = useCallback(() => {
    if (loading || loadingMore || !hasMore) {
      return;
    }
    loadMessages(page + 1, true);
  }, [hasMore, loadMessages, loading, loadingMore, page]);

  const handleMarkAsRead = async (messageId: string) => {
    const { success, error } = await markMessageAsRead(messageId);
    if (success) {
      loadMessages();
    } else {
      Alert.alert('Error', error || 'Failed to mark as read');
    }
  };

  const handleDelete = (messageId: string, subject: string) => {
    Alert.alert('Delete Message', `Are you sure you want to delete "${subject}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { success, error } = await deleteMessage(messageId);
          if (success) {
            Alert.alert('Success', 'Message deleted');
            loadMessages();
          } else {
            Alert.alert('Error', error || 'Failed to delete message');
          }
        },
      },
    ]);
  };

  const toggleExpand = (messageId: string) => {
    setExpandedId(expandedId === messageId ? null : messageId);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <View style={styles.container}>
      {/* Search and Filter */}
      <View style={styles.controls}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.mediumGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search messages..."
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
              All ({messages.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'unread' && styles.filterChipActive]}
            onPress={() => setFilterStatus('unread')}
          >
            <Text style={[styles.filterText, filterStatus === 'unread' && styles.filterTextActive]}>
              Unread ({unreadCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'read' && styles.filterChipActive]}
            onPress={() => setFilterStatus('read')}
          >
            <Text style={[styles.filterText, filterStatus === 'read' && styles.filterTextActive]}>
              Read ({messages.length - unreadCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Messages List */}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={messages.length === 0 ? styles.emptyListContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onEndReached={loadMoreMessages}
        onEndReachedThreshold={0.4}
        renderItem={({ item: message }) => (
            <TouchableOpacity
              key={message.id}
              style={[styles.messageCard, message.status === 'unread' && styles.messageCardUnread]}
              onPress={() => toggleExpand(message.id)}
              activeOpacity={0.7}
            >
              <View style={styles.messageHeader}>
                <View style={styles.messageUser}>
                  <Ionicons
                    name={message.status === 'unread' ? 'mail-unread' : 'mail-open'}
                    size={20}
                    color={message.status === 'unread' ? COLORS.primary : COLORS.mediumGray}
                  />
                  <View style={styles.messageUserInfo}>
                    <Text style={[styles.messageName, message.status === 'unread' && styles.messageNameUnread]}>
                      {message.full_name}
                    </Text>
                    <Text style={styles.messageEmail}>{message.email}</Text>
                  </View>
                </View>
                <Text style={styles.messageDate}>
                  {new Date(message.created_at).toLocaleDateString('en-ZA', { month: 'short', day: 'numeric' })}
                </Text>
              </View>

              <Text style={[styles.messageSubject, message.status === 'unread' && styles.messageSubjectUnread]}>
                {message.subject}
              </Text>

              {expandedId === message.id && (
                <>
                  <Text style={styles.messageBody}>{message.message}</Text>
                  {message.phone && (
                    <View style={styles.messagePhone}>
                      <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.messagePhoneText}>{message.phone}</Text>
                    </View>
                  )}
                  <View style={styles.messageActions}>
                    {message.status === 'unread' && (
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleMarkAsRead(message.id)}
                      >
                        <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.success} />
                        <Text style={[styles.actionText, { color: COLORS.success }]}>Mark as Read</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleDelete(message.id, message.subject)}
                    >
                      <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                      <Text style={[styles.actionText, { color: COLORS.error }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="mail-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Messages Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'No messages match the selected filter'}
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
  messageCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.small },
  messageCardUnread: { borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  
  messageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  messageUser: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  messageUserInfo: { flex: 1 },
  messageName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  messageNameUnread: { fontWeight: '700' },
  messageEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  messageDate: { fontSize: 11, color: COLORS.textSecondary },
  
  messageSubject: { fontSize: 14, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  messageSubjectUnread: { fontWeight: '700' },
  messageBody: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20, marginBottom: SPACING.sm },
  
  messagePhone: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.sm },
  messagePhoneText: { fontSize: 13, color: COLORS.textSecondary },
  
  messageActions: { flexDirection: 'row', gap: 12, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.lightGray },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 13, fontWeight: '600' },
  
  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
});
