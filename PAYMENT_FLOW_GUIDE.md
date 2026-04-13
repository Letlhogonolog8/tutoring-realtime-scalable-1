# Payment System - Visual Flow Guide

## 🎨 Complete Payment Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER JOURNEY                                 │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────┐
│   User Opens │
│   Booking    │
│   Screen     │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Fill Booking│
│     Form     │
│  (4 Steps)   │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Submit     │
│   Booking    │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────┐
│     Booking Success Screen           │
│  ┌────────────────────────────────┐  │
│  │  ✓ Booking Confirmed           │  │
│  │  Service: Web Development      │  │
│  │  Date: 2024-01-20              │  │
│  │  Time: 10:00                   │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  [Proceed to Payment] 💳       │  │
│  └────────────────────────────────┘  │
│                                      │
│  [Skip for Now]                      │
└──────────────┬───────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│        Checkout Screen               │
│  ┌────────────────────────────────┐  │
│  │  Service Summary               │  │
│  │  • Web Development             │  │
│  │  • Technical                   │  │
│  │  • 2024-01-20                  │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Price Breakdown               │  │
│  │  Service Fee:    R 5,000.00    │  │
│  │  VAT (15%):      R   750.00    │  │
│  │  ─────────────────────────     │  │
│  │  Total:          R 5,750.00    │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Payment Method                │  │
│  │  ○ Bank Transfer (EFT)         │  │
│  │  ○ Cash Payment                │  │
│  │  ○ Card Payment (Coming Soon)  │  │
│  └────────────────────────────────┘  │
│                                      │
│  [Proceed to Payment]                │
└──────────────┬───────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│    Payment Instructions Screen       │
│  ┌────────────────────────────────┐  │
│  │  ✓ Payment Created!            │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Payment Reference             │  │
│  │  BOOK-A3F7K2        [Copy 📋]  │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Amount to Pay                 │  │
│  │  R 5,750.00                    │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Bank Transfer Details         │  │
│  │  Bank: FNB            [Copy]   │  │
│  │  Account: Kindleah    [Copy]   │  │
│  │  Number: 62XXXXXX     [Copy]   │  │
│  │  Branch: 250655       [Copy]   │  │
│  └────────────────────────────────┘  │
│                                      │
│  [View My Bookings]                  │
└──────────────┬───────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│         Profile Screen               │
│  ┌────────────────────────────────┐  │
│  │  [Profile] [Bookings] [Payments]│ │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  💳 Web Development            │  │
│  │  R 5,750.00                    │  │
│  │  Ref: BOOK-A3F7K2              │  │
│  │  Status: [Pending]             │  │
│  │  Date: 2024-01-20              │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

## 🔄 Database Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                      DATABASE OPERATIONS                             │
└─────────────────────────────────────────────────────────────────────┘

User Submits Booking
       │
       ▼
┌──────────────────┐
│  INSERT INTO     │
│  bookings        │
│  status='pending'│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Return          │
│  booking_id      │
└────────┬─────────┘
         │
         ▼
User Clicks "Proceed to Payment"
         │
         ▼
┌──────────────────┐
│  INSERT INTO     │
│  payments        │
│  booking_id      │
│  amount          │
│  status='pending'│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  TRIGGER:        │
│  set_payment_    │
│  reference()     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Generate unique │
│  reference:      │
│  BOOK-XXXXXX     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Return payment  │
│  with reference  │
└────────┬─────────┘
         │
         ▼
Display Payment Instructions
         │
         ▼
User Makes Bank Transfer
         │
         ▼
Admin Verifies Payment
         │
         ▼
┌──────────────────┐
│  UPDATE payments │
│  SET status=     │
│  'confirmed'     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  TRIGGER:        │
│  update_booking_ │
│  on_payment()    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  UPDATE bookings │
│  SET status=     │
│  'confirmed'     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Send            │
│  Notification    │
└──────────────────┘
```

## 🗄️ Database Schema Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                      DATABASE TABLES                                 │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│      bookings        │
├──────────────────────┤
│ id (PK)              │
│ user_id (FK)         │◄─────┐
│ full_name            │      │
│ email                │      │
│ service_type         │      │
│ service_category     │      │
│ preferred_date       │      │
│ status               │      │
│ created_at           │      │
└──────────┬───────────┘      │
           │                  │
           │ 1:1              │
           │                  │
           ▼                  │
┌──────────────────────┐      │
│      payments        │      │
├──────────────────────┤      │
│ id (PK)              │      │
│ booking_id (FK)      │──────┘
│ user_id (FK)         │◄─────────┐
│ amount               │          │
│ currency             │          │
│ payment_method       │          │
│ status               │          │
│ payment_reference    │          │
│ transaction_id       │          │
│ paid_at              │          │
│ confirmed_at         │          │
│ created_at           │          │
└──────────────────────┘          │
                                  │
                                  │
┌──────────────────────┐          │
│   payment_methods    │          │
├──────────────────────┤          │
│ id (PK)              │          │
│ name                 │          │
│ type                 │          │
│ description          │          │
│ instructions         │          │
│ bank_details (JSONB) │          │
│ is_active            │          │
│ display_order        │          │
└──────────────────────┘          │
                                  │
                                  │
┌──────────────────────┐          │
│     auth.users       │          │
├──────────────────────┤          │
│ id (PK)              │──────────┘
│ email                │
│ created_at           │
└──────────────────────┘
```

## 🔐 Security Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ROW LEVEL SECURITY                                │
└─────────────────────────────────────────────────────────────────────┘

User Requests Payment Data
         │
         ▼
┌──────────────────┐
│  Check auth.uid()│
│  Is user logged  │
│  in?             │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
   YES       NO
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│ Allow  │  │ Deny   │
│ Query  │  │ Access │
└───┬────┘  └────────┘
    │
    ▼
┌──────────────────┐
│  RLS Policy:     │
│  user_id =       │
│  auth.uid()      │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
  MATCH    NO MATCH
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│ Return │  │ Return │
│ Data   │  │ Empty  │
└────────┘  └────────┘
```

## 💳 Payment Status State Machine

```
┌─────────────────────────────────────────────────────────────────────┐
│                    PAYMENT STATUS FLOW                               │
└─────────────────────────────────────────────────────────────────────┘

         ┌──────────┐
         │ PENDING  │ ◄─── Initial state when payment created
         └────┬─────┘
              │
         ┌────┴────┐
         │         │
         ▼         ▼
    ┌─────────┐  ┌─────────┐
    │CONFIRMED│  │ FAILED  │
    └────┬────┘  └─────────┘
         │
         ▼
    ┌─────────┐
    │COMPLETED│ ◄─── Service delivered
    └────┬────┘
         │
         ▼
    ┌─────────┐
    │REFUNDED │ ◄─── If refund issued
    └─────────┘

Status Transitions:
• PENDING → CONFIRMED (Admin verifies payment)
• PENDING → FAILED (Payment not received)
• CONFIRMED → COMPLETED (Service delivered)
• CONFIRMED → REFUNDED (Refund issued)
• COMPLETED → REFUNDED (Refund issued)
```

## 📊 Payment Method Selection Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                  PAYMENT METHOD SELECTION                            │
└─────────────────────────────────────────────────────────────────────┘

User on Checkout Screen
         │
         ▼
┌──────────────────┐
│  Fetch active    │
│  payment_methods │
│  WHERE is_active │
│  = true          │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Display methods │
│  ordered by      │
│  display_order   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  User selects    │
│  method          │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
   EFT      CASH
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│ Show   │  │ Show   │
│ Bank   │  │ Office │
│Details │  │Address │
└───┬────┘  └───┬────┘
    │           │
    └─────┬─────┘
          │
          ▼
    ┌──────────┐
    │  Create  │
    │  Payment │
    └──────────┘
```

## 🔄 Admin Verification Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                   ADMIN VERIFICATION PROCESS                         │
└─────────────────────────────────────────────────────────────────────┘

Daily Task: Check Pending Payments
         │
         ▼
┌──────────────────┐
│  Query Supabase: │
│  SELECT * FROM   │
│  payments WHERE  │
│  status='pending'│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Check bank      │
│  statement for   │
│  matching        │
│  reference       │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
  FOUND    NOT FOUND
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│ UPDATE │  │ Wait   │
│ status │  │ or     │
│ to     │  │ Contact│
│'confirm│  │ User   │
│ed'     │  └────────┘
└───┬────┘
    │
    ▼
┌──────────────────┐
│  Trigger fires:  │
│  Booking status  │
│  → 'confirmed'   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  User receives   │
│  notification    │
└──────────────────┘
```

## 📱 Mobile UI Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MOBILE SCREENS                                  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Booking Form   │───▶│  Success Screen │───▶│ Checkout Screen │
│                 │    │                 │    │                 │
│ • Step 1-4      │    │ • Confirmation  │    │ • Summary       │
│ • Service       │    │ • Details       │    │ • Pricing       │
│ • Date/Time     │    │ • [Proceed]     │    │ • Methods       │
│ • Submit        │    │ • [Skip]        │    │ • [Proceed]     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
                                                        ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Profile/       │◀───│  Payment        │◀───│  Instructions   │
│  Payments Tab   │    │  History        │    │  Screen         │
│                 │    │                 │    │                 │
│ • All payments  │    │ • Status        │    │ • Reference     │
│ • Status badges │    │ • Details       │    │ • Bank Details  │
│ • Details       │    │ • Amounts       │    │ • Copy buttons  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🎯 Key Integration Points

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SYSTEM INTEGRATIONS                               │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────┐
│   Booking    │
│   System     │
└──────┬───────┘
       │
       │ Creates booking_id
       │
       ▼
┌──────────────┐
│   Payment    │
│   System     │◄──────── Links to booking
└──────┬───────┘
       │
       │ Updates status
       │
       ▼
┌──────────────┐
│ Notification │
│   System     │◄──────── Sends confirmation
└──────┬───────┘
       │
       │ Tracks event
       │
       ▼
┌──────────────┐
│  Analytics   │
│   System     │◄──────── Records payment event
└──────────────┘
```

## ✅ Success Indicators

```
Payment Flow Success Metrics:

┌─────────────────────────────────────┐
│ Checkout Initiated:     100%        │
├─────────────────────────────────────┤
│ Payment Method Selected: 95%        │
├─────────────────────────────────────┤
│ Payment Created:        90%         │
├─────────────────────────────────────┤
│ Reference Copied:       85%         │
├─────────────────────────────────────┤
│ Payment Completed:      80%         │
└─────────────────────────────────────┘

Target: 80%+ completion rate
```

---

**This visual guide provides a complete overview of the payment system flow, from user interaction to database operations.**

For detailed implementation, see **PAYMENT_SYSTEM.md**  
For quick deployment, see **PAYMENT_DEPLOYMENT.md**
