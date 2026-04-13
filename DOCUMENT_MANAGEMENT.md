# Document Management System Documentation

## Overview

The Kindleah InvePro Document Management System allows users to upload, manage, and share files related to their bookings. It supports common file types including PDFs, Word documents, Excel spreadsheets, PowerPoint presentations, images, and ZIP archives.

## Features

### ✅ Core Features

1. **File Upload**
   - Drag-and-drop or file picker
   - Progress tracking
   - File validation
   - Size limits (50MB per file)
   - Storage limits (500MB per user)

2. **File Management**
   - View all uploaded documents
   - Download documents
   - Archive/restore documents
   - Delete documents
   - Organize by category

3. **File Organization**
   - Link documents to bookings
   - Categorize (draft, final, reference, other)
   - Track uploader (client or provider)
   - Add titles and descriptions

4. **Storage Management**
   - Track storage usage
   - Visual storage meter
   - Per-user storage limits
   - File count statistics

5. **Security**
   - Row Level Security (RLS)
   - User-specific file access
   - Secure file storage
   - Download logging

6. **File Sharing** (Future)
   - Share documents with other users
   - Set permissions (view, download, delete)
   - Expiry dates
   - Share tracking

## Database Schema

### Storage Bucket

```sql
Bucket: documents
- Public: false
- File size limit: 50MB
- Allowed MIME types: PDF, DOCX, XLSX, PPTX, Images, ZIP
```

### Tables

#### documents
```sql
- id UUID PRIMARY KEY
- user_id UUID (references auth.users)
- booking_id UUID (references bookings)
- file_name TEXT
- file_path TEXT
- file_size BIGINT
- file_type TEXT
- mime_type TEXT
- title TEXT
- description TEXT
- category TEXT ('draft', 'final', 'reference', 'other')
- uploaded_by TEXT ('client', 'provider')
- status TEXT ('active', 'archived', 'deleted')
- created_at TIMESTAMPTZ
- updated_at TIMESTAMPTZ
```

#### document_shares
```sql
- id UUID PRIMARY KEY
- document_id UUID (references documents)
- shared_with_user_id UUID (references auth.users)
- shared_by_user_id UUID (references auth.users)
- can_view BOOLEAN
- can_download BOOLEAN
- can_delete BOOLEAN
- expires_at TIMESTAMPTZ
- created_at TIMESTAMPTZ
```

#### document_downloads
```sql
- id UUID PRIMARY KEY
- document_id UUID (references documents)
- user_id UUID (references auth.users)
- ip_address TEXT
- user_agent TEXT
- downloaded_at TIMESTAMPTZ
```

### Views

#### user_document_stats
- Total documents per user
- Active/archived counts
- Total storage used
- Last upload date

#### booking_document_stats
- Documents per booking
- Client vs provider documents
- Total size per booking

### Functions

#### get_user_storage_used(user_id)
- Calculate total storage used by user
- Returns BIGINT (bytes)

#### get_booking_documents_count(booking_id)
- Count documents for a booking
- Returns INTEGER

#### log_document_download(document_id, ip, user_agent)
- Log document download
- Tracks analytics

#### archive_document(document_id)
- Soft delete document
- Changes status to 'archived'

#### restore_document(document_id)
- Restore archived document
- Changes status to 'active'

## Setup Instructions

### Step 1: Deploy Database Migration

```bash
# Run in Supabase SQL Editor
# File: supabase/migrations/20240118_document_management.sql
```

### Step 2: Install Dependencies

```bash
npm install expo-document-picker expo-file-system
```

### Step 3: Configure Storage Bucket

The migration automatically creates the storage bucket with:
- 50MB file size limit
- Allowed MIME types configured
- RLS policies enabled

### Step 4: Test Upload

1. Navigate to Profile → Documents tab
2. Click "Upload Document"
3. Select a file
4. Fill in details
5. Upload

## Supported File Types

| Type | Extensions | MIME Types |
|------|-----------|------------|
| **Documents** | .pdf | application/pdf |
| | .doc, .docx | application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document |
| | .xls, .xlsx | application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet |
| | .ppt, .pptx | application/vnd.ms-powerpoint, application/vnd.openxmlformats-officedocument.presentationml.presentation |
| **Images** | .jpg, .jpeg | image/jpeg |
| | .png | image/png |
| | .gif | image/gif |
| | .webp | image/webp |
| **Other** | .txt | text/plain |
| | .zip | application/zip |

## File Size Limits

- **Per File**: 50MB maximum
- **Per User**: 500MB total storage
- **Recommended**: Keep files under 10MB for faster uploads

## API Functions

### Upload Document

```typescript
import { uploadDocument } from '../lib/documents';

const result = await uploadDocument({
  file: {
    uri: 'file://...',
    name: 'document.pdf',
    size: 1024000,
    mimeType: 'application/pdf',
  },
  bookingId: 'uuid',
  title: 'My Document',
  description: 'Document description',
  category: 'draft',
  uploadedBy: 'client',
  onProgress: (progress) => {
    console.log(`${progress.percentage}% uploaded`);
  },
});

if (result.success) {
  console.log('Document uploaded:', result.document);
} else {
  console.error('Upload failed:', result.error);
}
```

### Download Document

```typescript
import { downloadDocument } from '../lib/documents';

const result = await downloadDocument(documentId);

if (result.success) {
  // Open URL in browser or download
  Linking.openURL(result.url);
} else {
  console.error('Download failed:', result.error);
}
```

### List Documents

```typescript
import { getUserDocuments } from '../lib/documents';

// Get all documents
const documents = await getUserDocuments();

// Filter by booking
const bookingDocs = await getUserDocuments({ bookingId: 'uuid' });

// Filter by category
const drafts = await getUserDocuments({ category: 'draft' });

// Filter by status
const archived = await getUserDocuments({ status: 'archived' });
```

### Delete Document

```typescript
import { deleteDocument } from '../lib/documents';

const result = await deleteDocument(documentId);

if (result.success) {
  console.log('Document deleted');
} else {
  console.error('Delete failed:', result.error);
}
```

### Archive/Restore

```typescript
import { archiveDocument, restoreDocument } from '../lib/documents';

// Archive
await archiveDocument(documentId);

// Restore
await restoreDocument(documentId);
```

### Get Statistics

```typescript
import { getUserDocumentStats } from '../lib/documents';

const stats = await getUserDocumentStats();

console.log('Total documents:', stats.total_documents);
console.log('Storage used:', stats.total_storage_used);
console.log('Last upload:', stats.last_upload_date);
```

## Components

### DocumentManager

Displays list of user's documents with management options.

```typescript
import DocumentManager from '../components/DocumentManager';

<DocumentManager />
```

**Features:**
- Storage usage meter
- Category filtering
- Document list with icons
- Download, archive, delete actions
- Pull to refresh

### DocumentUpload

Modal for uploading new documents.

```typescript
import DocumentUpload from '../components/DocumentUpload';

<DocumentUpload
  bookingId="uuid"
  uploadedBy="client"
  onUploadComplete={() => {
    // Refresh document list
  }}
/>
```

**Features:**
- File picker
- File validation
- Title and description
- Category selection
- Upload progress
- File size display

## User Flow

### Upload Flow

```
1. User clicks "Upload Document"
   ↓
2. File picker opens
   ↓
3. User selects file
   ↓
4. File validation
   ↓
5. Upload modal opens
   ↓
6. User enters title, description, category
   ↓
7. User clicks "Upload"
   ↓
8. Progress bar shows upload
   ↓
9. Success message
   ↓
10. Document appears in list
```

### Download Flow

```
1. User clicks download icon
   ↓
2. Confirmation dialog
   ↓
3. User confirms
   ↓
4. Signed URL generated
   ↓
5. Download logged
   ↓
6. File opens in browser/downloads
```

### Delete Flow

```
1. User clicks delete icon
   ↓
2. Confirmation dialog
   ↓
3. User confirms
   ↓
4. File deleted from storage
   ↓
5. Record deleted from database
   ↓
6. Document removed from list
```

## Security

### Row Level Security (RLS)

**Documents Table:**
```sql
-- Users can view their own documents
CREATE POLICY "Users can view their own documents"
  ON documents FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own documents
CREATE POLICY "Users can insert their own documents"
  ON documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own documents
CREATE POLICY "Users can update their own documents"
  ON documents FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own documents
CREATE POLICY "Users can delete their own documents"
  ON documents FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can view all documents
CREATE POLICY "Admins can view all documents"
  ON documents FOR SELECT
  USING (is_admin());
```

**Storage Bucket:**
```sql
-- Users can upload files
CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'documents');

-- Users can view their own files
CREATE POLICY "Users can view their own files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own files
CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

### File Path Structure

Files are stored with user-specific paths:
```
documents/
  └── {user_id}/
      ├── {timestamp}_{filename1}.pdf
      ├── {timestamp}_{filename2}.docx
      └── {timestamp}_{filename3}.xlsx
```

This ensures:
- User isolation
- No file name conflicts
- Easy cleanup
- Secure access

## Storage Management

### Storage Limits

- **Per File**: 50MB
- **Per User**: 500MB total
- **Bucket**: Unlimited (Supabase plan dependent)

### Checking Storage

```typescript
import { checkStorageLimit } from '../lib/documents';

const hasSpace = await checkStorageLimit(userId, fileSize);

if (!hasSpace) {
  Alert.alert('Storage Full', 'Please delete some files');
}
```

### Storage Meter

The DocumentManager component shows:
- Total storage used
- Storage limit
- Percentage used
- Visual progress bar
- Color coding (green/yellow/red)

## File Categories

### draft
- Work in progress
- Initial submissions
- Rough versions

### final
- Completed work
- Final submissions
- Approved versions

### reference
- Supporting documents
- Research materials
- Guidelines

### other
- Miscellaneous files
- Uncategorized documents

## Utilities

### Format File Size

```typescript
import { formatFileSize } from '../lib/documents';

formatFileSize(1024);        // "1 KB"
formatFileSize(1048576);     // "1 MB"
formatFileSize(52428800);    // "50 MB"
```

### Get File Icon

```typescript
import { getFileIcon } from '../lib/documents';

getFileIcon('application/pdf');        // "document-text"
getFileIcon('image/jpeg');             // "image"
getFileIcon('application/msword');     // "document"
```

### Get File Color

```typescript
import { getFileColor } from '../lib/documents';

getFileColor('application/pdf');       // "#EF4444" (red)
getFileColor('image/jpeg');            // "#10B981" (green)
getFileColor('application/msword');    // "#3B82F6" (blue)
```

## Admin Features

### View All Documents

Admins can view all user documents:

```sql
SELECT * FROM documents ORDER BY created_at DESC;
```

### Storage Analytics

```sql
-- Top storage users
SELECT 
  user_id,
  COUNT(*) as file_count,
  SUM(file_size) as total_size
FROM documents
WHERE status = 'active'
GROUP BY user_id
ORDER BY total_size DESC
LIMIT 10;

-- Storage by file type
SELECT 
  file_type,
  COUNT(*) as count,
  SUM(file_size) as total_size
FROM documents
WHERE status = 'active'
GROUP BY file_type
ORDER BY total_size DESC;
```

### Download Analytics

```sql
-- Most downloaded documents
SELECT 
  d.title,
  d.file_name,
  COUNT(dl.id) as download_count
FROM documents d
LEFT JOIN document_downloads dl ON d.id = dl.document_id
GROUP BY d.id, d.title, d.file_name
ORDER BY download_count DESC
LIMIT 10;
```

## Troubleshooting

### Upload Fails

**Issue**: File upload fails

**Solutions**:
1. Check file size (max 50MB)
2. Check file type (must be supported)
3. Check storage limit (max 500MB per user)
4. Check internet connection
5. Check Supabase storage bucket exists

### Cannot Download

**Issue**: Download button doesn't work

**Solutions**:
1. Check user is authenticated
2. Check file exists in storage
3. Check RLS policies
4. Check signed URL generation

### Storage Full

**Issue**: "Storage limit exceeded" error

**Solutions**:
1. Delete old files
2. Archive unused documents
3. Compress large files
4. Contact admin for limit increase

## Best Practices

### For Users

1. **Organize Files**
   - Use descriptive titles
   - Add descriptions
   - Choose correct category
   - Link to bookings

2. **Manage Storage**
   - Delete unnecessary files
   - Archive old documents
   - Compress large files
   - Monitor storage usage

3. **File Naming**
   - Use clear names
   - Include dates
   - Avoid special characters
   - Keep names short

### For Developers

1. **Validation**
   - Always validate file size
   - Check file type
   - Verify storage limits
   - Handle errors gracefully

2. **Security**
   - Never expose file paths
   - Use signed URLs
   - Implement RLS
   - Log downloads

3. **Performance**
   - Show upload progress
   - Compress images
   - Lazy load documents
   - Cache file lists

## Future Enhancements

### Planned Features

1. **File Sharing**
   - Share with other users
   - Set permissions
   - Expiry dates
   - Share links

2. **File Versioning**
   - Track file versions
   - Compare versions
   - Restore old versions
   - Version history

3. **File Preview**
   - Preview PDFs
   - Preview images
   - Preview documents
   - In-app viewer

4. **Bulk Operations**
   - Bulk upload
   - Bulk download
   - Bulk delete
   - Bulk archive

5. **Advanced Search**
   - Search by name
   - Search by content
   - Filter by date
   - Sort options

## Deployment Checklist

- [ ] Run database migration
- [ ] Install dependencies
- [ ] Test file upload
- [ ] Test file download
- [ ] Test file delete
- [ ] Verify storage limits
- [ ] Check RLS policies
- [ ] Test on mobile device
- [ ] Monitor storage usage
- [ ] Train users

## Conclusion

The Document Management System provides a complete solution for file handling in Kindleah InvePro. It's secure, user-friendly, and scalable.

**Status:** ✅ Production Ready  
**Security:** ✅ RLS Enabled  
**Storage:** ✅ Configured  
**Mobile:** ✅ Optimized  

**Access:** Profile → Documents Tab
