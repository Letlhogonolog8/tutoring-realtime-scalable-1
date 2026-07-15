import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { getAuditLog } from '../../lib/admin';
import { formatDateTime } from '../../lib/export';

interface AuditLogEntry {
  id: string;
  admin_id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  old_values: any;
  new_values: any;
  created_at: string;
}

const ACTION_ICONS: Record<string, string> = {
  create: 'add-circle',
  update: 'pencil',
  delete: 'trash',
  confirm: 'checkmark-circle',
  archive: 'archive',
  promote: 'arrow-up-circle',
  toggle: 'swap-horizontal',
};

const ACTION_COLORS: Record<string, string> = {
  create: COLORS.success,
  update: COLORS.primary,
  delete: COLORS.error,
  confirm: COLORS.success,
  archive: COLORS.warning,
  promote: '#7C3AED',
  toggle: COLORS.primary,
};

export default function AdminAuditLog() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const data = await getAuditLog(100);
    setLogs(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = logs.filter(
    (log) =>
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.resource_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getActionIcon = (action: string): string => {
    const key = Object.keys(ACTION_ICONS).find((k) => action.includes(k));
    return ACTION_ICONS[key || 'update'] || 'ellipse';
  };

  const getActionColor = (action: string): string => {
    const key = Object.keys(ACTION_COLORS).find((k) => action.includes(k));
    return ACTION_COLORS[key || 'update'] || COLORS.textSecondary;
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
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.mediumGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search audit logs..."
            placeholderTextColor={COLORS.mediumGray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <Text style={styles.countText}>
          {filteredLogs.length} log{filteredLogs.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <View style={styles.list}>
        {filteredLogs.length > 0 ? (
          filteredLogs.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.logCard}
            onPress={() => setExpandedId(expandedId === item.id ? null : item.id)}
            activeOpacity={0.7}
          >
            <View style={styles.logHeader}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: getActionColor(item.action) + '20' },
                ]}
              >
                <Ionicons
                  name={getActionIcon(item.action) as any}
                  size={18}
                  color={getActionColor(item.action)}
                />
              </View>
              <View style={styles.logInfo}>
                <Text style={styles.logAction}>{item.action}</Text>
                <Text style={styles.logResource}>
                  {item.resource_type}
                  {item.resource_id ? ` • ${item.resource_id.slice(0, 8)}...` : ''}
                </Text>
              </View>
              <View style={styles.logRight}>
                <Text style={styles.logTime}>{formatDateTime(item.created_at)}</Text>
                <Ionicons
                  name={expandedId === item.id ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.textSecondary}
                />
              </View>
            </View>

            {expandedId === item.id && (
              <View style={styles.logDetails}>
                {item.old_values && Object.keys(item.old_values).length > 0 && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Old Values:</Text>
                    <View style={styles.detailBox}>
                      <Text style={styles.detailText}>
                        {JSON.stringify(item.old_values, null, 2)}
                      </Text>
                    </View>
                  </View>
                )}
                {item.new_values && Object.keys(item.new_values).length > 0 && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>New Values:</Text>
                    <View style={styles.detailBox}>
                      <Text style={styles.detailText}>
                        {JSON.stringify(item.new_values, null, 2)}
                      </Text>
                    </View>
                  </View>
                )}
                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="person-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>
                      Admin: {item.admin_id.slice(0, 8)}...
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Audit Logs</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'No admin actions recorded yet'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.xs,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  countText: { fontSize: 12, color: COLORS.textSecondary },

  list: { padding: SPACING.md },

  logCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.small,
  },
  logHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logInfo: { flex: 1 },
  logAction: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  logResource: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  logRight: { alignItems: 'flex-end', gap: 2 },
  logTime: { fontSize: 11, color: COLORS.textSecondary },

  logDetails: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  detailSection: { marginBottom: SPACING.sm },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  detailBox: {
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
  },
  detailText: { fontSize: 11, color: COLORS.textPrimary, fontFamily: 'monospace' },
  metaRow: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, color: COLORS.textSecondary },

  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
