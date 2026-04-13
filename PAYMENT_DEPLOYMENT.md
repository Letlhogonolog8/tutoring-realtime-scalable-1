# Payment System - Quick Deployment Guide

## 🚀 Quick Start (5 Minutes)

### Step 1: Deploy Database Migration

1. Open your Supabase Dashboard
2. Go to **SQL Editor**
3. Copy and paste the contents of `supabase/migrations/20240116_payments.sql`
4. Click **Run**
5. Wait for success message: "✅ PAYMENT SYSTEM MIGRATION COMPLETED!"

### Step 2: Configure Bank Details

Update your bank account information:

```sql
UPDATE payment_methods
SET bank_details = '{
  "bank_name": "Your Bank Name",
  "account_name": "Your Business Name",
  "account_number": "YOUR_ACCOUNT_NUMBER",
  "branch_code": "YOUR_BRANCH_CODE",
  "account_type": "Business Cheque",
  "reference_format": "BOOK-{booking_id}"
}'::JSONB
WHERE type = 'eft';
```

### Step 3: Test the System

1. **Create a test booking**
   - Open the app
   - Go to Booking tab
   - Fill in the form and submit

2. **Test payment flow**
   - Click "Proceed to Payment"
   - Select payment method
   - View payment reference and bank details

3. **Check payment history**
   - Go to Profile tab
   - Click "Payments" tab
   - Verify payment appears with "Pending" status

### Step 4: Verify Payment (Admin)

When a user makes a payment, verify it in Supabase:

```sql
-- Find the payment by reference
SELECT * FROM payments WHERE payment_reference = 'BOOK-ABC123';

-- Confirm the payment
UPDATE payments 
SET status = 'confirmed', 
    confirmed_at = NOW(),
    transaction_id = 'BANK_TXN_ID'
WHERE payment_reference = 'BOOK-ABC123';
```

## 📋 Features Checklist

After deployment, verify these features work:

- [ ] Booking creates successfully
- [ ] "Proceed to Payment" button appears after booking
- [ ] Checkout screen shows service summary
- [ ] Price breakdown displays correctly (with VAT)
- [ ] Payment methods are selectable
- [ ] Payment reference is generated
- [ ] Bank details are displayed (for EFT)
- [ ] Copy-to-clipboard works for bank details
- [ ] Payment appears in Profile → Payments tab
- [ ] Payment status shows as "Pending"
- [ ] Admin can confirm payment in database
- [ ] Booking status updates to "Confirmed" after payment confirmation

## 🔧 Configuration Options

### Customize Service Prices

Edit `lib/payments.ts` and update the `calculateServicePrice` function:

```typescript
export function calculateServicePrice(serviceType: string): number {
  const prices: Record<string, number> = {
    'Literature Review': 2500,
    'Data Analysis': 3500,
    // Add or modify prices here
  };
  return prices[serviceType] || 2500;
}
```

### Add New Payment Methods

```sql
INSERT INTO payment_methods (
  name, 
  type, 
  description, 
  instructions, 
  is_active,
  display_order
) VALUES (
  'PayFast',
  'card',
  'Pay with credit/debit card',
  'You will be redirected to PayFast to complete your payment.',
  false,  -- Set to true when ready
  4
);
```

### Disable Payment Methods

```sql
-- Disable cash payments
UPDATE payment_methods 
SET is_active = false 
WHERE type = 'cash';
```

## 🔐 Security Notes

1. **Bank Details**: Store real bank details only in production
2. **Test Mode**: Use test account numbers during development
3. **RLS Policies**: Already configured - users can only see their own payments
4. **Payment Verification**: Always verify payments manually until automated verification is set up

## 📊 Monitoring Payments

### View All Pending Payments

```sql
SELECT 
  p.payment_reference,
  p.amount,
  p.created_at,
  b.full_name,
  b.email,
  b.service_type
FROM payments p
JOIN bookings b ON p.booking_id = b.id
WHERE p.status = 'pending'
ORDER BY p.created_at DESC;
```

### Daily Payment Summary

```sql
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total_payments,
  SUM(amount) as total_amount,
  COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_count,
  SUM(amount) FILTER (WHERE status = 'confirmed') as confirmed_amount
FROM payments
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

## 🐛 Troubleshooting

### Payment Not Created

**Issue**: User clicks "Proceed to Payment" but nothing happens

**Solution**:
1. Check browser console for errors
2. Verify user is authenticated
3. Check booking exists in database
4. Verify RLS policies are active

### Bank Details Not Showing

**Issue**: Bank details don't appear on checkout screen

**Solution**:
```sql
-- Check if bank details exist
SELECT bank_details FROM payment_methods WHERE type = 'eft';

-- Update if missing
UPDATE payment_methods
SET bank_details = '{"bank_name": "FNB", "account_name": "Business", "account_number": "123456", "branch_code": "250655", "account_type": "Cheque"}'::JSONB
WHERE type = 'eft';
```

### Payment History Empty

**Issue**: User can't see their payments

**Solution**:
1. Check user is logged in
2. Verify payment has correct user_id
3. Check RLS policies:
```sql
-- Test RLS policy
SELECT * FROM payments WHERE user_id = 'USER_UUID_HERE';
```

## 🎯 Next Steps

### Immediate (Production Ready)
- ✅ Manual payment verification via database
- ✅ Email notifications for payment confirmations
- ✅ Payment history tracking

### Short Term (1-2 weeks)
- [ ] Payment proof upload feature
- [ ] Automated email receipts
- [ ] Payment reminder notifications

### Long Term (1-3 months)
- [ ] PayFast integration for card payments
- [ ] Automated bank verification
- [ ] Refund management system
- [ ] Payment analytics dashboard

## 📞 Support

If you encounter issues:

1. Check the main documentation: `PAYMENT_SYSTEM.md`
2. Review database logs in Supabase Dashboard
3. Test with the SQL queries provided above
4. Check user authentication status

## ✅ Production Checklist

Before going live:

- [ ] Database migration deployed successfully
- [ ] Real bank details configured
- [ ] Test payment flow completed
- [ ] Payment verification process documented
- [ ] Team trained on payment confirmation
- [ ] Backup payment method available (phone/email)
- [ ] Customer support ready for payment queries
- [ ] Payment terms and conditions added
- [ ] Refund policy documented
- [ ] Tax compliance verified (VAT registration)

## 🎉 You're Done!

Your payment system is now live and ready to accept payments!

**Remember**: Always verify payments manually until you set up automated verification.

---

**Need Help?** Check `PAYMENT_SYSTEM.md` for detailed documentation.
