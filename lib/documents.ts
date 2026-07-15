import { supabase } from './supabase';
import * as DocumentPicker from 'expo-document-picker';

// ============================================================================
// TYPES
// ============================================================================

export interface Document {
  id: string;
  user_id: string;
  booking_id?: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  mime_type: string;
  title?: string;
  description?: string;
  category: 'draft' | 'final' | 'reference' | 'other';
  uploaded_by: 'client' | 'provider';
  status: 'active' | 'archived' | 'deleted';
  created_at: string;
  updated_at: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface DocumentStats {
  total_documents: number;
  active_documents: number;
  archived_documents: number;
  total_storage_used: number;
  last_upload_date: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_STORAGE_PER_USER = 500 * 1024 * 1024; // 500MB

export const ALLOWED_FILE_TYPES = {
  'application/pdf': { ext: '.pdf', name: 'PDF' },
  'application/msword': { ext: '.doc', name: 'Word Document' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: '.docx', name: 'Word Document' },
  'application/vnd.ms-excel': { ext: '.xls', name: 'Excel Spreadsheet' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { ext: '.xlsx', name: 'Excel Spreadsheet' },
  'application/vnd.ms-powerpoint': { ext: '.ppt', name: 'PowerPoint' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { ext: '.pptx', name: 'PowerPoint' },
  'image/jpeg': { ext: '.jpg', name: 'JPEG Image' },
  'image/png': { ext: '.png', name: 'PNG Image' },
  'image/gif': { ext: '.gif', name: 'GIF Image' },
  'image/webp': { ext: '.webp', name: 'WebP Image' },
  'text/plain': { ext: '.txt', name: 'Text File' },
  'application/zip': { ext: '.zip', name: 'ZIP Archive' },
};

// ============================================================================
// FILE PICKER
// ============================================================================

export async function pickDocument(): Promise<DocumentPicker.DocumentPickerResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: Object.keys(ALLOWED_FILE_TYPES),
      copyToCacheDirectory: true,
    });

    return result;
  } catch (err) {
    console.error('Error picking document:', err);
    throw err;
  }
}

// ============================================================================
// FILE VALIDATION
// ============================================================================

export function validateFile(file: { size?: number; mimeType?: string }): {
  valid: boolean;
  error?: string;
} {
  if (!file.size) {
    return { valid: false, error: 'File size is unknown' };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds ${formatFileSize(MAX_FILE_SIZE)} limit`,
    };
  }

  if (file.mimeType && !ALLOWED_FILE_TYPES[file.mimeType as keyof typeof ALLOWED_FILE_TYPES]) {
    return { valid: false, error: 'File type not supported' };
  }

  return { valid: true };
}

export async function checkStorageLimit(userId: string, fileSize: number): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('get_user_storage_used', {
      target_user_id: userId,
    });

    if (error) throw error;

    const currentUsage = data || 0;
    return currentUsage + fileSize <= MAX_STORAGE_PER_USER;
  } catch (err) {
    console.error('Error checking storage limit:', err);
    return false;
  }
}

// ============================================================================
// UPLOAD
// ============================================================================

export async function uploadDocument(params: {
  file: { uri: string; name: string; size: number; mimeType: string };
  bookingId?: string;
  title?: string;
  description?: string;
  category?: 'draft' | 'final' | 'reference' | 'other';
  uploadedBy?: 'client' | 'provider';
  onProgress?: (progress: UploadProgress) => void;
}): Promise<{ success: boolean; document?: Document; error?: string }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    // Validate file
    const validation = validateFile(params.file);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check storage limit
    const hasSpace = await checkStorageLimit(user.id, params.file.size);
    if (!hasSpace) {
      return {
        success: false,
        error: 'Storage limit exceeded. Please delete some files.',
      };
    }

    // Generate unique file path
    const timestamp = Date.now();
    const fileExt = params.file.name.split('.').pop();
    const fileName = `${timestamp}_${params.file.name}`;
    const filePath = `${user.id}/${fileName}`;

    params.onProgress?.({
      loaded: 0,
      total: params.file.size,
      percentage: 0,
    });

    const fileResponse = await fetch(params.file.uri);
    const arrayBuffer = await fileResponse.arrayBuffer();

    params.onProgress?.({
      loaded: Math.round(params.file.size * 0.5),
      total: params.file.size,
      percentage: 50,
    });

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, arrayBuffer, {
        contentType: params.file.mimeType,
        upsert: false,
      });

    params.onProgress?.({
      loaded: params.file.size,
      total: params.file.size,
      percentage: 100,
    });

    if (uploadError) throw uploadError;

    // Create document record
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        booking_id: params.bookingId,
        file_name: params.file.name,
        file_path: filePath,
        file_size: params.file.size,
        file_type: fileExt || 'unknown',
        mime_type: params.file.mimeType,
        title: params.title || params.file.name,
        description: params.description,
        category: params.category || 'other',
        uploaded_by: params.uploadedBy || 'client',
        status: 'active',
      })
      .select()
      .single();

    if (dbError) throw dbError;

    return { success: true, document };
  } catch (err: any) {
    console.error('Error uploading document:', err);
    return { success: false, error: err.message || 'Failed to upload document' };
  }
}

// ============================================================================
// DOWNLOAD
// ============================================================================

export async function downloadDocument(
  documentId: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    // Get document metadata
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (docError) throw docError;

    // Get signed URL
    const { data: urlData, error: urlError } = await supabase.storage
      .from('documents')
      .createSignedUrl(document.file_path, 3600); // 1 hour expiry

    if (urlError) throw urlError;

    // Log download
    await supabase.rpc('log_document_download', {
      p_document_id: documentId,
    });

    return { success: true, url: urlData.signedUrl };
  } catch (err: any) {
    console.error('Error downloading document:', err);
    return { success: false, error: err.message || 'Failed to download document' };
  }
}

// ============================================================================
// LIST DOCUMENTS
// ============================================================================

export async function getUserDocuments(filters?: {
  bookingId?: string;
  category?: string;
  status?: string;
  limit?: number;
}): Promise<Document[]> {
  try {
    let query = supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.bookingId) {
      query = query.eq('booking_id', filters.bookingId);
    }

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    if (filters?.status) {
      query = query.eq('status', filters.status);
    } else {
      query = query.eq('status', 'active');
    }

    query = query.limit(filters?.limit ?? 100);

    const { data, error } = await query;
    if (error) throw error;

    return data || [];
  } catch (err) {
    console.error('Error fetching documents:', err);
    return [];
  }
}

export async function getBookingDocuments(bookingId: string): Promise<Document[]> {
  return getUserDocuments({ bookingId, status: 'active' });
}

// ============================================================================
// DELETE
// ============================================================================

export async function deleteDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get document metadata
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (docError) throw docError;

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([document.file_path]);

    if (storageError) throw storageError;

    // Delete from database
    const { error: dbError } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (dbError) throw dbError;

    return { success: true };
  } catch (err: any) {
    console.error('Error deleting document:', err);
    return { success: false, error: err.message || 'Failed to delete document' };
  }
}

// ============================================================================
// ARCHIVE/RESTORE
// ============================================================================

export async function archiveDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await supabase.rpc('archive_document', { p_document_id: documentId });
    return { success: true };
  } catch (err: any) {
    console.error('Error archiving document:', err);
    return { success: false, error: err.message || 'Failed to archive document' };
  }
}

export async function restoreDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await supabase.rpc('restore_document', { p_document_id: documentId });
    return { success: true };
  } catch (err: any) {
    console.error('Error restoring document:', err);
    return { success: false, error: err.message || 'Failed to restore document' };
  }
}

// ============================================================================
// STATISTICS
// ============================================================================

export async function getUserDocumentStats(): Promise<DocumentStats | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_document_stats')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data ?? {
      total_documents: 0,
      active_documents: 0,
      archived_documents: 0,
      total_storage_used: 0,
      last_upload_date: '',
    };
  } catch (err) {
    console.error('Error fetching document stats:', err);
    return {
      total_documents: 0,
      active_documents: 0,
      archived_documents: 0,
      total_storage_used: 0,
      last_upload_date: '',
    };
  }
}

export async function getBookingDocumentStats(bookingId: string) {
  try {
    const { data, error } = await supabase
      .from('booking_document_stats')
      .select('*')
      .eq('booking_id', bookingId)
      .single();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Error fetching booking document stats:', err);
    return null;
  }
}

// ============================================================================
// UTILITIES
// ============================================================================

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

export function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.includes('pdf')) return 'document-text';
  if (mimeType.includes('word')) return 'document';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'grid';
  if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'easel';
  if (mimeType.includes('zip')) return 'archive';
  return 'document-outline';
}

export function getFileColor(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '#10B981';
  if (mimeType.includes('pdf')) return '#EF4444';
  if (mimeType.includes('word')) return '#3B82F6';
  if (mimeType.includes('excel')) return '#10B981';
  if (mimeType.includes('powerpoint')) return '#F59E0B';
  return '#6B7280';
}

