# Admin Dashboard Documentation

## Overview

The Kindleah InvePro Admin Dashboard is a comprehensive management system that allows business owners and administrators to manage bookings, view contact messages, track client activity, verify payments, and monitor business analytics.

## Features

### ✅ Core Features

1. **Role-Based Access Control (RBAC)**
   - Admin and Super Admin roles
   - Database-level Row Level Security (RLS)
   - Secure authentication checks

2. **Dashboard Overview**
   - Real-time statistics
   - Revenue breakdown
   - Popular services analytics
   - Recent activity feed

3. **Bookings Management**
   - View all bookings
   - Update booking status (pending/confirmed/completed/cancelled)
   - Search and filter bookings
   - Delete bookings

4. **Messages Inbox**
   - View all contact messages
   - Mark messages as read/unread
   - Search and filter messages
   - Delete messages

5. **Client Management**
   - View all registered clients
   - Client activity history
   - Booking and payment statistics
   - Search clients

6. **Payment Verification**
   - View all payments
   - Confirm pending payments
   - Add transaction IDs
   - Search and filter payments

7. **Admin Audit Log**
   - Track all admin actions
   - View action history
   - Monitor changes

## Database Schema

### New Tables

#### profiles (modified)
```sql
- role TEXT DEFAULT 'user'  -- 'user', 'admin', 'super_admin'
```

#### admin_audit_log
```sql
- id UUID PRIMARY KEY
- admin_id UUID (references auth.users)
- action TEXT
- resource_type TEXT
- resource_id UUID
- old_values JSONB
- new_values JSONB
- ip_address TEXT
- user_agent TEXT
- created_at TIMESTAMPTZ
```

### New Views

#### admin_booking_stats
- Aggregate booking statistics
- Status breakdown
- Time-based metrics

#### admin_revenue_stats
- Total revenue
- Revenue by status
- Average payment
- Time-based revenue

#### admin_popular_services
- Top 10 services
- Booking counts
- Confirmation rates

#### admin_client_activity
- Client summary
- Booking history
- Payment history
- Total spent

#### admin_recent_activity
- Combined activity feed
- Bookings, payments, messages
- Last 50 activities

### New Functions

#### is_admin()
```sql
RETURNS BOOLEAN
-- Checks if current user has admin or super_admin role
```

#### is_super_admin()
```sql
RETURNS BOOLEAN
-- Checks if current user has super_admin role
```

#### get_user_role()
```sql
RETURNS TEXT
-- Returns the role of the current user
```

#### promote_to_admin(user_email TEXT)
```sql
RETURNS VOID
-- Promotes a user to admin role
```

#### log_admin_action(...)
```sql
RETURNS VOID
-- Logs admin actions to audit log
```

## Setup Instructions

### Step 1: Deploy Database Migration

```bash
# Run in Supabase SQL Editor
# File: supabase/migrations/20240117_admin_dashboard.sql
```

### Step 2: Create First Admin User

```sql
-- Replace with your email
SELECT promote_to_admin('your-email@example.com');
```

### Step 3: Verify Admin Access

```sql
-- Check your role
SELECT role FROM profiles WHERE id = auth.uid();
```

### Step 4: Access Dashboard

Navigate to: `/admin/dashboard`

## User Roles

### User (Default)
- Can view own bookings
- Can view own payments
- Can view own messages
- Cannot access admin dashboard

### Admin
- Full access to admin dashboard
- Can view all bookings, payments, messages
- Can update booking statuses
- Can confirm payments
- Can mark messages as read
- Can view all clients
- Can view analytics

### Super Admin
- All admin permissions
- Can promote users to admin
- Can view audit logs
- Future: Can manage other admins

## Admin Dashboard Screens

### 1. Overview Tab

**Features:**
- Total bookings count
- Total revenue
- Pending bookings
- Unique clients count
- Revenue breakdown by status
- Top 5 popular services
- Recent activity feed (last 10)

**Metrics:**
- Bookings last 7 days
- Bookings last 30 days
- Revenue last 7 days
- Revenue last 30 days
- Average payment amount

### 2. Bookings Tab

**Features:**
- View all bookings
- Search by name, email, service
- Filter by status (all/pending/confirmed/completed/cancelled)
- Update booking status
- Delete bookings
- View booking details

**Actions:**
- Click status badge to change status
- Click delete icon to remove booking
- Pull to refresh

### 3. Messages Tab

**Features:**
- View all contact messages
- Search by name, email, subject
- Filter by status (all/unread/read)
- Mark as read
- Delete messages
- Expand to view full message

**Actions:**
- Tap message to expand/collapse
- Mark as read button
- Delete button
- Pull to refresh

### 4. Clients Tab

**Features:**
- View all registered clients
- Search by name, email, phone
- View client statistics
- Total bookings per client
- Total payments per client
- Total spent per client
- Registration date
- Last booking date

**Metrics:**
- Total clients count
- Total bookings across all clients
- Total revenue from all clients

### 5. Payments Tab

**Features:**
- View all payments
- Search by name, email, reference
- Filter by status (all/pending/confirmed/completed/failed/refunded)
- Confirm pending payments
- Add transaction IDs
- View payment details

**Actions:**
- Click "Confirm Payment" button
- Enter transaction ID (optional)
- Pull to refresh
- Pending payments alert at bottom

## API Functions

### Role Checking

```typescript
// Check if user is admin
const isAdmin = await checkIsAdmin();

// Get user role
const role = await getUserRole();
```

### Dashboard Statistics

```typescript
// Get all stats
const stats = await getAdminStats();
// Returns: { bookings: {...}, revenue: {...} }

// Get popular services
const services = await getPopularServices();

// Get client activity
const clients = await getClientActivity();

// Get recent activity
const activity = await getRecentActivity();
```

### Bookings Management

```typescript
// Get all bookings
const bookings = await getAllBookings({
  status: 'pending',
  search: 'john',
  limit: 50
});

// Update booking status
const result = await updateBookingStatus(bookingId, 'confirmed');

// Delete booking
const result = await deleteBooking(bookingId);
```

### Messages Management

```typescript
// Get all messages
const messages = await getAllMessages({
  status: 'unread',
  search: 'support',
  limit: 50
});

// Mark as read
const result = await markMessageAsRead(messageId);

// Delete message
const result = await deleteMessage(messageId);
```

### Payments Management

```typescript
// Get all payments
const payments = await getAllPayments({
  status: 'pending',
  search: 'BOOK-',
  limit: 50
});

// Confirm payment
const result = await confirmPayment(paymentId, 'TXN123456');
```

### Audit Log

```typescript
// Get audit log
const logs = await getAuditLog(50);
```

## Security Features

### Row Level Security (RLS)

All admin views and functions are protected by RLS policies:

```sql
-- Only admins can view admin data
CREATE POLICY "Admins can view all bookings"
  ON bookings FOR SELECT
  USING (is_admin() OR auth.uid() = user_id);

-- Only admins can update bookings
CREATE POLICY "Admins can update all bookings"
  ON bookings FOR UPDATE
  USING (is_admin());
```

### Authentication

- User must be logged in
- User must have admin or super_admin role
- Access denied alert for non-admins
- Automatic redirect to home for unauthorized users

### Audit Logging

All admin actions are logged:
- Booking status updates
- Payment confirmations
- Message deletions
- Booking deletions

## Access Control

### How to Access Admin Dashboard

**Option 1: Direct URL**
```
Navigate to: /admin/dashboard
```

**Option 2: Hidden Link**
Add a hidden link in your app (e.g., long-press on logo)

**Option 3: Admin Menu**
Add admin menu item for authenticated admins

### Checking Access

The dashboard automatically:
1. Checks if user is logged in
2. Verifies admin role via database
3. Shows loading screen during verification
4. Denies access with alert if not admin
5. Redirects to home page

## Usage Examples

### Promote User to Admin

```sql
-- In Supabase SQL Editor
SELECT promote_to_admin('user@example.com');
```

### View Pending Bookings

1. Open admin dashboard
2. Go to Bookings tab
3. Click "Pending" filter
4. View all pending bookings

### Confirm Payment

1. Open admin dashboard
2. Go to Payments tab
3. Click "Pending" filter
4. Find payment by reference
5. Click "Confirm Payment"
6. Enter transaction ID (optional)
7. Click "Confirm"

### Mark Message as Read

1. Open admin dashboard
2. Go to Messages tab
3. Click "Unread" filter
4. Tap message to expand
5. Click "Mark as Read"

### Update Booking Status

1. Open admin dashboard
2. Go to Bookings tab
3. Find booking
4. Tap status badge
5. Select new status
6. Confirm

## Troubleshooting

### Cannot Access Dashboard

**Issue:** "Access Denied" alert

**Solution:**
1. Check if user is logged in
2. Verify user has admin role:
```sql
SELECT role FROM profiles WHERE email = 'your-email@example.com';
```
3. If role is 'user', promote to admin:
```sql
SELECT promote_to_admin('your-email@example.com');
```

### No Data Showing

**Issue:** Empty lists in dashboard

**Solution:**
1. Check if data exists in database
2. Verify RLS policies are active
3. Check user role permissions
4. Pull to refresh

### Stats Not Updating

**Issue:** Statistics showing old data

**Solution:**
1. Pull to refresh on Overview tab
2. Check database views are created
3. Verify data in source tables

## Best Practices

### Security

1. **Limit Admin Access**
   - Only promote trusted users
   - Use super_admin for sensitive operations
   - Regularly review admin list

2. **Monitor Audit Log**
   - Check audit log regularly
   - Look for suspicious activity
   - Track who made changes

3. **Secure Access**
   - Use strong passwords
   - Enable 2FA if available
   - Don't share admin credentials

### Operations

1. **Daily Tasks**
   - Check pending bookings
   - Verify pending payments
   - Review unread messages
   - Monitor statistics

2. **Weekly Tasks**
   - Review client activity
   - Analyze popular services
   - Check revenue trends
   - Review audit log

3. **Monthly Tasks**
   - Generate reports
   - Analyze growth metrics
   - Review admin access
   - Update pricing if needed

## Performance

### Optimization

- Views are pre-computed for fast access
- Indexes on frequently queried columns
- Efficient RLS policies
- Pagination support (limit parameter)

### Caching

- Pull to refresh updates data
- Statistics cached until refresh
- Real-time updates not implemented (use refresh)

## Future Enhancements

### Planned Features

1. **Advanced Analytics**
   - Revenue charts
   - Booking trends
   - Client retention metrics
   - Service performance

2. **Bulk Operations**
   - Bulk status updates
   - Bulk message actions
   - Export to CSV

3. **Notifications**
   - New booking alerts
   - Payment confirmation alerts
   - Message notifications

4. **Reports**
   - Monthly revenue reports
   - Client activity reports
   - Service performance reports

5. **Admin Management**
   - Manage admin users
   - Role permissions
   - Activity monitoring

## Support

### Common Questions

**Q: How do I create the first admin?**
A: Run `SELECT promote_to_admin('your-email@example.com');` in Supabase SQL Editor

**Q: Can I have multiple admins?**
A: Yes, promote multiple users using the promote_to_admin function

**Q: What's the difference between admin and super_admin?**
A: Currently the same, but super_admin is reserved for future advanced features

**Q: Can I demote an admin?**
A: Yes, update the role in profiles table: `UPDATE profiles SET role = 'user' WHERE email = 'email@example.com';`

**Q: Is the audit log visible to regular admins?**
A: Yes, all admins can view the audit log

## Deployment Checklist

- [ ] Run database migration
- [ ] Create first admin user
- [ ] Test admin access
- [ ] Verify all tabs work
- [ ] Test booking status updates
- [ ] Test payment confirmation
- [ ] Test message management
- [ ] Review security policies
- [ ] Train admin users
- [ ] Document admin procedures

## Conclusion

The Admin Dashboard provides a complete management solution for Kindleah InvePro. It's secure, feature-rich, and easy to use.

**Status:** ✅ Production Ready  
**Security:** ✅ RLS Enabled  
**Audit:** ✅ Full Logging  
**Mobile:** ✅ Optimized  

**Access:** `/admin/dashboard`
