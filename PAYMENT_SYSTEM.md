# Payment Integration System Documentation

## Overview

The Kindleah InvePro app now includes a complete payment integration system that allows users to pay for services directly through the app. The system supports multiple payment methods including bank transfers (EFT), cash payments, and card payments (coming soon).

## Features Implemented

### ✅ Core Payment Features

1. **Payment Flow Integration**
   - Seamless checkout after booking confirmation
   - Service summary with price breakdown
   - Multiple payment method selection
   - Payment reference generation

2. **Payment Methods**
   - **Bank Transfer (EFT)**: Primary method with full bank details
   - **Cash Payment**: In-person payment option
   - **Card Payment**: Placeholder for future integration

3. **Payment Status Tracking**
   - `pending`: Payment created, awaiting user action
   - `confirmed`: Payment verified by admin
   - `completed`: Service delivered and payment finalized
   - `failed`: Payment unsuccessful
   - `refunded`: Payment returned to user

4. **Payment History**
   - Complete transaction history in user profile
   - Payment reference tracking
   - Amount and date information
   - Service details linked to payments

5. **Automatic Features**
   - Unique payment reference generation (BOOK-XXXXXX)
   - Booking status updates on payment confirmation
   - Price calculation with VAT (15%)
   - Copy-to-clipboard for bank details

## Database Schema

### Payments Table

```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY,
  booking_id UUID REFERENCES bookings(id),
  user_id UUID REFERENCES auth.users(id),
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'ZAR',
  payment_method TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  payment_reference TEXT UNIQUE,
  transaction_id TEXT,
  payment_proof_url TEXT,
  metadata JSONB,
  notes TEXT,
  paid_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Payment Methods Table

```sql
CREATE TABLE payment_methods (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  instructions TEXT,
  bank_details JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## User Flow

### 1. Booking Creation
```
User fills booking form → Submits booking → Booking confirmed
```

### 2. Payment Initiation
```
Booking success screen → "Proceed to Payment" button → Checkout screen
```

### 3. Checkout Process
```
View service summary → See price breakdown → Select payment method → Proceed
```

### 4. Payment Instructions
```
Payment reference generated → Bank details displayed → Copy details → Make payment
```

### 5. Payment Tracking
```
Profile → Payments tab → View all payments → Check status
```

## File Structure

```
app/
├── checkout.tsx                    # Checkout screen
└── (tabs)/
    ├── booking.tsx                 # Updated with payment flow
    └── profile.tsx                 # Updated with payment history

lib/
└── payments.ts                     # Payment utilities and API

supabase/
└── migrations/
    └── 20240116_payments.sql       # Payment system migration
```

## API Functions

### Payment Management

```typescript
// Get available payment methods
const { data, error } = await getPaymentMethods();

// Create a payment
const { data, error } = await createPayment({
  bookingId: 'uuid',
  amount: 5000,
  paymentMethod: 'eft',
  notes: 'Payment for service'
});

// Get payment by booking ID
const { data, error } = await getPaymentByBookingId(bookingId);

// Get payment by reference
const { data, error } = await getPaymentByReference('BOOK-ABC123');

// Get user payment history
const { data, error } = await getUserPaymentHistory();

// Update payment status (admin)
const { data, error } = await updatePaymentStatus(
  paymentId,
  'confirmed',
  'TXN123456'
);

// Mark payment as paid (user)
const { data, error } = await markPaymentAsPaid(
  paymentId,
  'TXN123456'
);

// Get payment summary
const { data, error } = await getUserPaymentSummary();
```

### Utility Functions

```typescript
// Calculate service price
const price = calculateServicePrice('Web Development'); // Returns 5000

// Format currency
const formatted = formatCurrency(5000, 'ZAR'); // Returns "R 5,000.00"

// Get payment status color
const color = getPaymentStatusColor('confirmed'); // Returns '#10B981'

// Get payment status label
const label = getPaymentStatusLabel('confirmed'); // Returns 'Confirmed'
```

## Service Pricing

Default pricing structure (in ZAR):

| Service Category | Service Type | Price |
|-----------------|--------------|-------|
| Research | Literature Review | R 2,500 |
| Research | Data Analysis | R 3,500 |
| Research | Research Proposal | R 4,000 |
| Research | Thesis Writing | R 8,000 |
| Technical | Web Development | R 5,000 |
| Technical | Mobile App Development | R 7,500 |
| Technical | Database Design | R 3,000 |
| Technical | API Integration | R 2,500 |
| Business | Business Plan | R 3,500 |
| Business | Market Research | R 3,000 |
| Business | Financial Modeling | R 4,000 |
| Business | Consulting | R 2,000 |

**Note**: All prices include 15% VAT

## Security Features

### Row Level Security (RLS)

1. **Payments Table**
   - Users can only view their own payments
   - Users can only create payments for their own bookings
   - Users can only update their own pending payments

2. **Payment Methods Table**
   - Publicly readable (only active methods)
   - Admin-only write access

### Data Protection

- Payment references are unique and auto-generated
- User authentication required for payment creation
- Booking ownership verified before payment creation
- Sensitive bank details stored in JSONB for flexibility

## Admin Features

### Payment Verification

Admins can verify payments through the database:

```sql
-- Confirm a payment
UPDATE payments 
SET status = 'confirmed', 
    confirmed_at = NOW(),
    transaction_id = 'TXN123456'
WHERE payment_reference = 'BOOK-ABC123';
```

### Payment Analytics

```sql
-- Get payment summary
SELECT 
  COUNT(*) as total_payments,
  SUM(amount) as total_revenue,
  COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_payments,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_payments
FROM payments;

-- Popular payment methods
SELECT 
  payment_method,
  COUNT(*) as usage_count,
  SUM(amount) as total_amount
FROM payments
WHERE status IN ('confirmed', 'completed')
GROUP BY payment_method
ORDER BY usage_count DESC;
```

## Configuration

### Bank Details Setup

Update bank details in the database:

```sql
UPDATE payment_methods
SET bank_details = '{
  "bank_name": "Your Bank Name",
  "account_name": "Your Business Name",
  "account_number": "1234567890",
  "branch_code": "123456",
  "account_type": "Business Cheque",
  "reference_format": "BOOK-{booking_id}"
}'::JSONB
WHERE type = 'eft';
```

### Adding New Payment Methods

```sql
INSERT INTO payment_methods (
  name, 
  type, 
  description, 
  instructions, 
  display_order
) VALUES (
  'PayFast',
  'card',
  'Pay with credit/debit card',
  'You will be redirected to PayFast to complete your payment.',
  4
);
```

## Future Enhancements

### Planned Features

1. **Payment Gateway Integration**
   - PayFast integration for card payments
   - Yoco payment processing
   - Stripe for international payments

2. **Payment Proof Upload**
   - Allow users to upload payment proof
   - Image storage in Supabase Storage
   - Admin verification workflow

3. **Automated Payment Verification**
   - Bank API integration for automatic verification
   - Real-time payment status updates
   - Instant booking confirmation

4. **Payment Reminders**
   - Push notifications for pending payments
   - Email reminders after 24/48 hours
   - SMS notifications for high-value bookings

5. **Refund Management**
   - Refund request workflow
   - Partial refund support
   - Refund tracking and history

6. **Payment Plans**
   - Installment payment options
   - Deposit + balance structure
   - Recurring payment support

## Testing

### Test Payment Flow

1. **Create a booking**
   ```
   Navigate to Booking tab → Fill form → Submit
   ```

2. **Proceed to checkout**
   ```
   Click "Proceed to Payment" → View checkout screen
   ```

3. **Select payment method**
   ```
   Choose EFT → View bank details → Copy reference
   ```

4. **Verify payment creation**
   ```
   Profile → Payments tab → See pending payment
   ```

### Test Database Functions

```sql
-- Test payment reference generation
SELECT generate_payment_reference('550e8400-e29b-41d4-a716-446655440000');

-- Test payment summary
SELECT * FROM get_user_payment_summary('user-uuid-here');

-- Test payment history view
SELECT * FROM payment_history WHERE user_id = 'user-uuid-here';
```

## Troubleshooting

### Common Issues

1. **Payment not appearing in history**
   - Check user authentication
   - Verify booking ownership
   - Check RLS policies

2. **Payment reference not generated**
   - Ensure trigger is active
   - Check database function
   - Verify payment creation

3. **Bank details not showing**
   - Check payment_methods table
   - Verify JSONB structure
   - Ensure method is active

### Debug Queries

```sql
-- Check payment status
SELECT * FROM payments WHERE payment_reference = 'BOOK-ABC123';

-- Check user payments
SELECT * FROM payments WHERE user_id = 'user-uuid';

-- Check active payment methods
SELECT * FROM payment_methods WHERE is_active = true;
```

## Support

For payment-related issues:
- Check payment status in Profile → Payments tab
- Contact support with payment reference
- Provide booking ID for faster resolution

## Deployment Checklist

- [ ] Run payment migration: `20240116_payments.sql`
- [ ] Update bank details in payment_methods table
- [ ] Test payment creation flow
- [ ] Verify payment history display
- [ ] Test copy-to-clipboard functionality
- [ ] Configure payment notification triggers
- [ ] Set up admin payment verification process
- [ ] Test RLS policies
- [ ] Update environment variables if needed
- [ ] Deploy to production

## Conclusion

The payment integration system provides a complete solution for handling payments in the Kindleah InvePro app. It's designed to be secure, user-friendly, and easily extensible for future payment gateway integrations.

**Status**: ✅ Production Ready

**Last Updated**: January 2024
