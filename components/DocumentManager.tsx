import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';
import {
  getUserDocuments,
  deleteDocument,
  archiveDocument,
  downloadDocument,
  getUserDocumentStats,
  formatFileSize,
  getFileIcon,
  getFileColor,
  Document,
  DocumentStats,
  MAX_STORAGE_PER_USER,
} from '../lib/documents';

export default function DocumentManager() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    const filters = filterCategory !== 'all' ? { category: filterCategory } : undefined;
    const [docs, docStats] = await Promise.all([
      getUserDocuments(filters),
      getUserDocumentStats(),
    ]);
    setDocuments(docs);
    setStats(docStats);
    setLoading(false);
  }, [filterCategory]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDocuments();
    setRefreshing(false);
  };

  const handleDownload = async (document: Document) => {
    Alert.alert(
      'Download Document',
      `Download ${document.file_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download',
          onPress: async () => {
            const { success, url, error } = await downloadDocument(document.id);
            if (success && url) {
              Linking.openURL(url);
            } else {
              Alert.alert('Error', error || 'Failed to download document');
            }
          },
        },
      ]
    );
  };

  const handleDelete = (document: Document) => {
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete ${document.file_name}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { success, error } = await deleteDocument(document.id);
            if (success) {
              Alert.alert('Success', 'Document deleted successfully');
              loadDocuments();
            } else {
              Alert.alert('Error', error || 'Failed to delete document');
            }
          },
        },
      ]
    );
  };

  const handleArchive = async (document: Document) => {
    const { success, error } = await archiveDocument(document.id);
    if (success) {
      Alert.alert('Success', 'Document archived');
      loadDocuments();
    } else {
      Alert.alert('Error', error || 'Failed to archive document');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading documents...</Text>
      </View>
    );
  }

  const storagePercentage = stats
    ? (stats.total_storage_used / MAX_STORAGE_PER_USER) * 100
    : 0;

  return (
    <View style={styles.container}>
      {/* Storage Stats */}
      {stats && (
        <View style={styles.statsCard}>
          <View style={styles.statsHeader}>
            <View style={styles.statsInfo}>
              <Text style={styles.statsTitle}>Storage Used</Text>
              <Text style={styles.statsValue}>
                {formatFileSize(stats.total_storage_used)} / {formatFileSize(MAX_STORAGE_PER_USER)}
              </Text>
            </View>
            <View style={styles.statsCount}>
              <Text style={styles.statsCountValue}>{stats.active_documents}</Text>
              <Text style={styles.statsCountLabel}>Files</Text>
            </View>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(storagePercentage, 100)}%`,
                  backgroundColor:
                    storagePercentage > 90
                      ? COLORS.error
                      : storagePercentage > 70
                      ? COLORS.warning
                      : COLORS.success,
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>{storagePercentage.toFixed(1)}% used</Text>
        </View>
      )}

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {['all', 'draft', 'final', 'reference', 'other'].map((category) => (
          <TouchableOpacity
            key={category}
            style={[styles.filterChip, filterCategory === category && styles.filterChipActive]}
            onPress={() => setFilterCategory(category)}
          >
            <Text
              style={[styles.filterText, filterCategory === category && styles.filterTextActive]}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Documents List */}
      <FlatList
        data={documents}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={documents.length === 0 ? styles.emptyListContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        renderItem={({ item: doc }) => (
            <View key={doc.id} style={styles.documentCard}>
              <View style={styles.documentHeader}>
                <View
                  style={[styles.fileIcon, { backgroundColor: getFileColor(doc.mime_type) + '20' }]}
                >
                  <Ionicons
                    name={getFileIcon(doc.mime_type) as any}
                    size={24}
                    color={getFileColor(doc.mime_type)}
                  />
                </View>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle} numberOfLines={1}>
                    {doc.title || doc.file_name}
                  </Text>
                  <Text style={styles.documentMeta}>
                    {formatFileSize(doc.file_size)} • {new Date(doc.created_at).toLocaleDateString()}
                  </Text>
                  {doc.description && (
                    <Text style={styles.documentDescription} numberOfLines={2}>
                      {doc.description}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.documentFooter}>
                <View style={styles.documentTags}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{doc.category}</Text>
                  </View>
                  <View style={[styles.tag, { backgroundColor: COLORS.primary + '15' }]}>
                    <Text style={[styles.tagText, { color: COLORS.primary }]}>
                      {doc.uploaded_by}
                    </Text>
                  </View>
                </View>
                <View style={styles.documentActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleDownload(doc)}
                  >
                    <Ionicons name="download-outline" size={20} color={COLORS.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleArchive(doc)}
                  >
                    <Ionicons name="archive-outline" size={20} color={COLORS.warning} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleDelete(doc)}
                  >
                    <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={64} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Documents</Text>
            <Text style={styles.emptyText}>
              {filterCategory !== 'all'
                ? `No ${filterCategory} documents found`
                : 'Upload your first document to get started'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.offWhite },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  loadingText: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm },

  statsCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.small,
  },
  statsHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md },
  statsInfo: { flex: 1 },
  statsTitle: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600', marginBottom: 4 },
  statsValue: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  statsCount: { alignItems: 'center' },
  statsCountValue: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  statsCountLabel: { fontSize: 11, color: COLORS.textSecondary },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.lightGray,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: { height: '100%', borderRadius: 4 },
  progressText: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'right' },

  filterScroll: { marginTop: SPACING.md },
  filterContent: { paddingHorizontal: SPACING.lg, gap: 8 },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  filterTextActive: { color: COLORS.white },

  list: { flex: 1, padding: SPACING.lg },
  emptyListContent: { flexGrow: 1 },
  documentCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  documentHeader: { flexDirection: 'row', marginBottom: SPACING.sm },
  fileIcon: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  documentInfo: { flex: 1 },
  documentTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  documentMeta: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  documentDescription: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },

  documentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  documentTags: { flexDirection: 'row', gap: 6 },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.lightGray,
  },
  tagText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textTransform: 'capitalize' },
  documentActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 6 },

  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: SPACING.lg,
  },
});
