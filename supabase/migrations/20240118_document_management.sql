-- ============================================================================
-- DOCUMENT MANAGEMENT SYSTEM MIGRATION
-- ============================================================================
-- Creates storage bucket, file tracking tables, and RLS policies
-- ============================================================================

-- ============================================================================
-- STEP 1: CREATE STORAGE BUCKET
-- ============================================================================

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  52428800, -- 50MB limit
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- STEP 2: CREATE DOCUMENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Ownership
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  
  -- File Information
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_type TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  
  -- Document Metadata
  title TEXT,
  description TEXT,
  category TEXT, -- 'draft', 'final', 'reference', 'other'
  uploaded_by TEXT NOT NULL, -- 'client' or 'provider'
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'archived', 'deleted'
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_booking_id ON documents(booking_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);

-- ============================================================================
-- STEP 3: CREATE DOCUMENT SHARES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS document_shares (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE NOT NULL,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_by_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Permissions
  can_view BOOLEAN DEFAULT TRUE,
  can_download BOOLEAN DEFAULT TRUE,
  can_delete BOOLEAN DEFAULT FALSE,
  
  -- Expiry
  expires_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_document_shares_document_id ON document_shares(document_id);
CREATE INDEX IF NOT EXISTS idx_document_shares_shared_with ON document_shares(shared_with_user_id);

-- ============================================================================
-- STEP 4: CREATE DOWNLOAD LOGS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS document_downloads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address TEXT,
  user_agent TEXT,
  downloaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_document_downloads_document_id ON document_downloads(document_id);
CREATE INDEX IF NOT EXISTS idx_document_downloads_user_id ON document_downloads(user_id);

-- ============================================================================
-- STEP 5: ROW LEVEL SECURITY - DOCUMENTS
-- ============================================================================

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Users can view their own documents
DROP POLICY IF EXISTS "Users can view their own documents" ON documents;
CREATE POLICY "Users can view their own documents"
  ON documents FOR SELECT
  USING (auth.uid() = user_id);

-- Users can view documents shared with them
DROP POLICY IF EXISTS "Users can view shared documents" ON documents;
CREATE POLICY "Users can view shared documents"
  ON documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM document_shares
      WHERE document_shares.document_id = documents.id
      AND document_shares.shared_with_user_id = auth.uid()
      AND (document_shares.expires_at IS NULL OR document_shares.expires_at > NOW())
    )
  );

-- Admins can view all documents
DROP POLICY IF EXISTS "Admins can view all documents" ON documents;
CREATE POLICY "Admins can view all documents"
  ON documents FOR SELECT
  USING (is_admin());

-- Users can insert their own documents
DROP POLICY IF EXISTS "Users can insert their own documents" ON documents;
CREATE POLICY "Users can insert their own documents"
  ON documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own documents
DROP POLICY IF EXISTS "Users can update their own documents" ON documents;
CREATE POLICY "Users can update their own documents"
  ON documents FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own documents
DROP POLICY IF EXISTS "Users can delete their own documents" ON documents;
CREATE POLICY "Users can delete their own documents"
  ON documents FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can update all documents
DROP POLICY IF EXISTS "Admins can update all documents" ON documents;
CREATE POLICY "Admins can update all documents"
  ON documents FOR UPDATE
  USING (is_admin());

-- ============================================================================
-- STEP 6: ROW LEVEL SECURITY - DOCUMENT SHARES
-- ============================================================================

ALTER TABLE document_shares ENABLE ROW LEVEL SECURITY;

-- Users can view shares they created or received
DROP POLICY IF EXISTS "Users can view their shares" ON document_shares;
CREATE POLICY "Users can view their shares"
  ON document_shares FOR SELECT
  USING (
    auth.uid() = shared_by_user_id 
    OR auth.uid() = shared_with_user_id
  );

-- Users can create shares for their documents
DROP POLICY IF EXISTS "Users can create shares" ON document_shares;
CREATE POLICY "Users can create shares"
  ON document_shares FOR INSERT
  WITH CHECK (
    auth.uid() = shared_by_user_id
    AND EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = document_id
      AND documents.user_id = auth.uid()
    )
  );

-- Users can delete shares they created
DROP POLICY IF EXISTS "Users can delete their shares" ON document_shares;
CREATE POLICY "Users can delete their shares"
  ON document_shares FOR DELETE
  USING (auth.uid() = shared_by_user_id);

-- ============================================================================
-- STEP 7: ROW LEVEL SECURITY - DOWNLOAD LOGS
-- ============================================================================

ALTER TABLE document_downloads ENABLE ROW LEVEL SECURITY;

-- Users can view their own download logs
DROP POLICY IF EXISTS "Users can view their downloads" ON document_downloads;
CREATE POLICY "Users can view their downloads"
  ON document_downloads FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert download logs
DROP POLICY IF EXISTS "Users can insert download logs" ON document_downloads;
CREATE POLICY "Users can insert download logs"
  ON document_downloads FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admins can view all download logs
DROP POLICY IF EXISTS "Admins can view all downloads" ON document_downloads;
CREATE POLICY "Admins can view all downloads"
  ON document_downloads FOR SELECT
  USING (is_admin());

-- ============================================================================
-- STEP 8: STORAGE BUCKET POLICIES
-- ============================================================================

-- Allow authenticated users to upload files
DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'documents');

-- Users can view their own files
DROP POLICY IF EXISTS "Users can view their own files" ON storage.objects;
CREATE POLICY "Users can view their own files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can update their own files
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
CREATE POLICY "Users can update their own files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own files
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;
CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can view all files
DROP POLICY IF EXISTS "Admins can view all files" ON storage.objects;
CREATE POLICY "Admins can view all files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND is_admin()
  );

-- ============================================================================
-- STEP 9: HELPER FUNCTIONS
-- ============================================================================

-- Function: Get user's total storage used
CREATE OR REPLACE FUNCTION get_user_storage_used(target_user_id UUID)
RETURNS BIGINT AS $$
BEGIN
  RETURN COALESCE(
    (SELECT SUM(file_size) FROM documents WHERE user_id = target_user_id AND status = 'active'),
    0
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get booking documents count
CREATE OR REPLACE FUNCTION get_booking_documents_count(target_booking_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN COALESCE(
    (SELECT COUNT(*) FROM documents WHERE booking_id = target_booking_id AND status = 'active'),
    0
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Log document download
CREATE OR REPLACE FUNCTION log_document_download(
  p_document_id UUID,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO document_downloads (document_id, user_id, ip_address, user_agent)
  VALUES (p_document_id, auth.uid(), p_ip_address, p_user_agent);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Archive document (soft delete)
CREATE OR REPLACE FUNCTION archive_document(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE documents
  SET status = 'archived', updated_at = NOW()
  WHERE id = p_document_id
  AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Restore archived document
CREATE OR REPLACE FUNCTION restore_document(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE documents
  SET status = 'active', updated_at = NOW()
  WHERE id = p_document_id
  AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 10: VIEWS
-- ============================================================================

-- View: Document statistics per user
DROP VIEW IF EXISTS user_document_stats;
CREATE OR REPLACE VIEW user_document_stats AS
SELECT 
  user_id,
  COUNT(*) as total_documents,
  COUNT(*) FILTER (WHERE status = 'active') as active_documents,
  COUNT(*) FILTER (WHERE status = 'archived') as archived_documents,
  SUM(file_size) as total_storage_used,
  MAX(created_at) as last_upload_date
FROM documents
GROUP BY user_id;

-- View: Document statistics per booking
DROP VIEW IF EXISTS booking_document_stats;
CREATE OR REPLACE VIEW booking_document_stats AS
SELECT 
  booking_id,
  COUNT(*) as total_documents,
  COUNT(*) FILTER (WHERE uploaded_by = 'client') as client_documents,
  COUNT(*) FILTER (WHERE uploaded_by = 'provider') as provider_documents,
  SUM(file_size) as total_size
FROM documents
WHERE booking_id IS NOT NULL AND status = 'active'
GROUP BY booking_id;

-- Grant access
GRANT SELECT ON user_document_stats TO authenticated;
GRANT SELECT ON booking_document_stats TO authenticated;

-- ============================================================================
-- STEP 11: TRIGGERS
-- ============================================================================

-- Trigger: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_documents_updated_at ON documents;
CREATE TRIGGER trigger_update_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_documents_updated_at();

-- ============================================================================
-- STEP 12: COMMENTS
-- ============================================================================

COMMENT ON TABLE documents IS 'Stores metadata for all uploaded documents';
COMMENT ON TABLE document_shares IS 'Tracks document sharing between users';
COMMENT ON TABLE document_downloads IS 'Logs all document downloads for analytics';
COMMENT ON FUNCTION get_user_storage_used IS 'Calculate total storage used by a user';
COMMENT ON FUNCTION get_booking_documents_count IS 'Count documents for a specific booking';
COMMENT ON VIEW user_document_stats IS 'Aggregate document statistics per user';
COMMENT ON VIEW booking_document_stats IS 'Aggregate document statistics per booking';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ DOCUMENT MANAGEMENT SYSTEM COMPLETED!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created features:';
  RAISE NOTICE '   • Storage bucket (50MB limit)';
  RAISE NOTICE '   • Documents table';
  RAISE NOTICE '   • Document shares table';
  RAISE NOTICE '   • Download logs table';
  RAISE NOTICE '   • RLS policies for security';
  RAISE NOTICE '   • Storage bucket policies';
  RAISE NOTICE '   • Helper functions';
  RAISE NOTICE '   • Statistics views';
  RAISE NOTICE '';
  RAISE NOTICE '📁 Supported file types:';
  RAISE NOTICE '   • PDF, DOCX, XLSX, PPTX';
  RAISE NOTICE '   • Images (JPEG, PNG, GIF, WebP)';
  RAISE NOTICE '   • Text files, ZIP archives';
  RAISE NOTICE '';
  RAISE NOTICE '🔐 Security:';
  RAISE NOTICE '   • Row Level Security enabled';
  RAISE NOTICE '   • User-specific file access';
  RAISE NOTICE '   • Download tracking';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Document system is ready! 📄';
  RAISE NOTICE '============================================';
END $$;
