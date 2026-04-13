-- ============================================================================
-- PAYMENT SYSTEM MIGRATION
-- ============================================================================
-- Creates tables for payment processing, tracking, and history
-- ============================================================================

-- ============================================================================
-- PAYMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Payment Details
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'ZAR' NOT NULL,
  payment_method TEXT NOT NULL, -- 'eft', 'card', 'cash'
  
  -- Payment Status
  status TEXT DEFAULT 'pending' NOT NULL, -- 'pending', 'confirmed', 'completed', 'failed', 'refunded'
  
  -- Payment Reference (for EFT/Bank Transfer)
  payment_reference TEXT UNIQUE,
  
  -- Transaction Details
  transaction_id TEXT,
  payment_proof_url TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::JSONB,
  notes TEXT,
  
  -- Timestamps
  paid_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(payment_reference);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

-- ============================================================================
-- PAYMENT METHODS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'eft', 'card', 'cash'
  description TEXT,
  instructions TEXT,
  bank_details JSONB, -- For EFT: {bank_name, account_name, account_number, branch_code, reference_format}
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default payment methods
INSERT INTO payment_methods (name, type, description, instructions, bank_details, display_order) VALUES
(
  'Bank Transfer (EFT)',
  'eft',
  'Direct bank transfer - Most common method',
  'Transfer the amount to our bank account and use your booking reference as the payment reference.',
  '{"bank_name": "First National Bank", "account_name": "Kindleah InvePro", "account_number": "62XXXXXXXX", "branch_code": "250655", "account_type": "Business Cheque", "reference_format": "BOOK-{booking_id}"}'::JSONB,
  1
),
(
  'Cash Payment',
  'cash',
  'Pay in person at our office',
  'Visit our office to make a cash payment. Please bring your booking reference.',
  NULL,
  2
),
(
  'Card Payment',
  'card',
  'Credit/Debit card (Coming Soon)',
  'Online card payment integration coming soon.',
  NULL,
  3
) ON CONFLICT DO NOTHING;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Users can view their own payments
DROP POLICY IF EXISTS "Users can view their own payments" ON payments;
CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create payments for their bookings
DROP POLICY IF EXISTS "Users can create payments" ON payments;
CREATE POLICY "Users can create payments"
  ON payments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (
      SELECT 1 FROM bookings 
      WHERE bookings.id = booking_id 
      AND bookings.user_id = auth.uid()
    )
  );

-- Users can update their own pending payments
DROP POLICY IF EXISTS "Users can update pending payments" ON payments;
CREATE POLICY "Users can update pending payments"
  ON payments FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending');

-- Payment methods are publicly readable
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Payment methods are publicly readable" ON payment_methods;
CREATE POLICY "Payment methods are publicly readable"
  ON payment_methods FOR SELECT
  USING (is_active = TRUE);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function: Generate unique payment reference
CREATE OR REPLACE FUNCTION generate_payment_reference(p_booking_id UUID)
RETURNS TEXT AS $$
DECLARE
  ref_number TEXT;
  ref_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate reference: BOOK-XXXXXX (6 random uppercase alphanumeric)
    ref_number := 'BOOK-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT || CLOCK_TIMESTAMP()::TEXT) FROM 1 FOR 6));
    
    -- Check if reference already exists
    SELECT EXISTS(SELECT 1 FROM payments WHERE payment_reference = ref_number) INTO ref_exists;
    
    -- Exit loop if unique
    EXIT WHEN NOT ref_exists;
  END LOOP;
  
  RETURN ref_number;
END;
$$ LANGUAGE plpgsql;

-- Function: Auto-generate payment reference on insert
CREATE OR REPLACE FUNCTION set_payment_reference()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.payment_reference IS NULL THEN
    NEW.payment_reference := generate_payment_reference(NEW.booking_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Set payment reference
DROP TRIGGER IF EXISTS trigger_set_payment_reference ON payments;
CREATE TRIGGER trigger_set_payment_reference
  BEFORE INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION set_payment_reference();

-- Function: Update booking status when payment is confirmed
CREATE OR REPLACE FUNCTION update_booking_on_payment()
RETURNS TRIGGER AS $$
BEGIN
  -- When payment is confirmed, update booking status
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    UPDATE bookings 
    SET status = 'confirmed', updated_at = NOW()
    WHERE id = NEW.booking_id;
    
    NEW.confirmed_at := NOW();
  END IF;
  
  -- Update timestamp
  NEW.updated_at := NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update booking on payment confirmation
DROP TRIGGER IF EXISTS trigger_update_booking_on_payment ON payments;
CREATE TRIGGER trigger_update_booking_on_payment
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_booking_on_payment();

-- Function: Get payment summary for user
DROP FUNCTION IF EXISTS get_user_payment_summary(UUID);
CREATE OR REPLACE FUNCTION get_user_payment_summary(target_user_id UUID)
RETURNS TABLE (
  total_payments BIGINT,
  total_amount DECIMAL,
  pending_payments BIGINT,
  pending_amount DECIMAL,
  confirmed_payments BIGINT,
  confirmed_amount DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT AS total_payments,
    COALESCE(SUM(amount), 0)::DECIMAL AS total_amount,
    COUNT(*) FILTER (WHERE status = 'pending')::BIGINT AS pending_payments,
    COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0)::DECIMAL AS pending_amount,
    COUNT(*) FILTER (WHERE status IN ('confirmed', 'completed'))::BIGINT AS confirmed_payments,
    COALESCE(SUM(amount) FILTER (WHERE status IN ('confirmed', 'completed')), 0)::DECIMAL AS confirmed_amount
  FROM payments
  WHERE user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- VIEWS
-- ============================================================================

-- View: Payment history with booking details
DROP VIEW IF EXISTS payment_history;
CREATE OR REPLACE VIEW payment_history AS
SELECT 
  p.id,
  p.booking_id,
  p.user_id,
  p.amount,
  p.currency,
  p.payment_method,
  p.status,
  p.payment_reference,
  p.transaction_id,
  p.paid_at,
  p.confirmed_at,
  p.created_at,
  b.service_type,
  b.service_category,
  b.preferred_date,
  b.full_name,
  b.email
FROM payments p
LEFT JOIN bookings b ON p.booking_id = b.id;

GRANT SELECT ON payment_history TO authenticated;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE payments IS 'Stores all payment transactions for bookings';
COMMENT ON TABLE payment_methods IS 'Available payment methods and their configurations';
COMMENT ON FUNCTION generate_payment_reference(UUID) IS 'Generates unique payment reference for EFT transfers';
COMMENT ON VIEW payment_history IS 'Combined view of payments with booking details';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ PAYMENT SYSTEM MIGRATION COMPLETED!';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created tables:';
  RAISE NOTICE '   • payments';
  RAISE NOTICE '   • payment_methods';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Applied Row Level Security';
  RAISE NOTICE '⚡ Added payment triggers';
  RAISE NOTICE '💳 Configured payment methods';
  RAISE NOTICE '📈 Created payment views';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Payment system is ready! 💰';
  RAISE NOTICE '============================================';
END $$;
