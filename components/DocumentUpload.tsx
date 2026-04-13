import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';
import {
  pickDocument,
  uploadDocument,
  validateFile,
  formatFileSize,
  getFileIcon,
  getFileColor,
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE,
} from '../lib/documents';

interface DocumentUploadProps {
  bookingId?: string;
  onUploadComplete?: () => void;
  uploadedBy?: 'client' | 'provider';
}

export default function DocumentUpload({
  bookingId,
  onUploadComplete,
  uploadedBy = 'client',
}: DocumentUploadProps) {
  const [visible, setVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'draft' | 'final' | 'reference' | 'other'>('other');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handlePickFile = async () => {
    try {
      const result = await pickDocument();
      
      if (result.canceled) return;

      const file = result.assets[0];
      
      // Validate file
      const validation = validateFile({
        size: file.size,
        mimeType: file.mimeType,
      });

      if (!validation.valid) {
        Alert.alert('Invalid File', validation.error);
        return;
      }

      setSelectedFile(file);
      setTitle(file.name);
      setVisible(true);
    } catch (err) {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const startProgressTimer = () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setUploadProgress(0);
    progressTimerRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 88) {
          if (progressTimerRef.current) clearInterval(progressTimerRef.current);
          return prev;
        }
        return prev + 2;
      });
    }, 150);
  };

  const stopProgressTimer = (finalValue: number) => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setUploadProgress(finalValue);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a title for the document');
      return;
    }

    setUploading(true);
    setUploadError(null);
    startProgressTimer();

    const { success, error } = await uploadDocument({
      file: {
        uri: selectedFile.uri,
        name: selectedFile.name,
        size: selectedFile.size,
        mimeType: selectedFile.mimeType,
      },
      bookingId,
      title: title.trim(),
      description: description.trim(),
      category,
      uploadedBy,
      onProgress: () => {},
    });

    if (success) {
      stopProgressTimer(100);
      setUploading(false);
      setVisible(false);
      resetForm();
      onUploadComplete?.();
    } else {
      stopProgressTimer(0);
      setUploading(false);
      setUploadError(error || 'Upload failed. Please try again.');
    }
  };

  const resetForm = () => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setSelectedFile(null);
    setTitle('');
    setDescription('');
    setCategory('other');
    setUploadProgress(0);
    setUploadError(null);
  };

  const handleCancel = () => {
    setVisible(false);
    resetForm();
  };

  return (
    <>
      {/* Upload Button */}
      <TouchableOpacity style={styles.uploadBtn} onPress={handlePickFile} activeOpacity={0.8}>
        <Ionicons name="cloud-upload" size={20} color={COLORS.white} />
        <Text style={styles.uploadBtnText}>Upload Document</Text>
      </TouchableOpacity>

      {/* Upload Modal */}
      <Modal visible={visible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload Document</Text>
              <TouchableOpacity onPress={handleCancel} disabled={uploading}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Selected File */}
              {selectedFile && (
                <View style={styles.filePreview}>
                  <View
                    style={[
                      styles.filePreviewIcon,
                      { backgroundColor: getFileColor(selectedFile.mimeType) + '20' },
                    ]}
                  >
                    <Ionicons
                      name={getFileIcon(selectedFile.mimeType) as any}
                      size={32}
                      color={getFileColor(selectedFile.mimeType)}
                    />
                  </View>
                  <View style={styles.filePreviewInfo}>
                    <Text style={styles.filePreviewName} numberOfLines={1}>
                      {selectedFile.name}
                    </Text>
                    <Text style={styles.filePreviewSize}>{formatFileSize(selectedFile.size)}</Text>
                  </View>
                </View>
              )}

              {/* Title */}
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter document title"
                placeholderTextColor={COLORS.mediumGray}
                value={title}
                onChangeText={setTitle}
                editable={!uploading}
              />

              {/* Description */}
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add a description (optional)"
                placeholderTextColor={COLORS.mediumGray}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!uploading}
              />

              {/* Category */}
              <Text style={styles.label}>Category *</Text>
              <View style={styles.categoryRow}>
                {(['draft', 'final', 'reference', 'other'] as const).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
                    onPress={() => setCategory(cat)}
                    disabled={uploading}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        category === cat && styles.categoryTextActive,
                      ]}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* File Info */}
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                  <Text style={styles.infoText}>
                    Max file size: {formatFileSize(MAX_FILE_SIZE)}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="document" size={16} color={COLORS.primary} />
                  <Text style={styles.infoText}>
                    Supported: PDF, DOCX, XLSX, PPTX, Images, ZIP
                  </Text>
                </View>
              </View>

              {/* Upload Progress */}
              {uploading && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
                  </View>
                  <Text style={styles.progressText}>Uploading… {uploadProgress.toFixed(0)}%</Text>
                </View>
              )}

              {/* Upload Error + Retry */}
              {!uploading && uploadError ? (
                <View style={styles.errorContainer}>
                  <View style={styles.errorRow}>
                    <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                    <Text style={styles.errorText}>{uploadError}</Text>
                  </View>
                  <TouchableOpacity style={styles.retryBtn} onPress={handleUpload} activeOpacity={0.8}>
                    <Ionicons name="refresh" size={15} color={COLORS.white} />
                    <Text style={styles.retryBtnText}>Retry Upload</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </ScrollView>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={handleCancel}
                disabled={uploading}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.uploadModalBtn, uploading && { opacity: 0.6 }]}
                onPress={handleUpload}
                disabled={uploading || !selectedFile}
              >
                {uploading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={18} color={COLORS.white} />
                    <Text style={styles.uploadModalBtnText}>Upload</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  uploadBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  modalBody: { padding: SPACING.lg },

  filePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
  },
  filePreviewIcon: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  filePreviewInfo: { flex: 1 },
  filePreviewName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  filePreviewSize: { fontSize: 13, color: COLORS.textSecondary },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    marginTop: SPACING.md,
  },
  input: {
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  textArea: { minHeight: 80 },

  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.offWhite,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  categoryChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  categoryText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  categoryTextActive: { color: COLORS.white },

  infoCard: {
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    gap: 8,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { fontSize: 12, color: COLORS.textSecondary, flex: 1 },

  errorContainer: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.error + '12',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: 10,
  },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  errorText: { flex: 1, fontSize: 13, color: COLORS.error, lineHeight: 18 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.error,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    gap: 6,
  },
  retryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },

  progressContainer: { marginTop: SPACING.lg },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.lightGray,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  progressText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  uploadModalBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  uploadModalBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
