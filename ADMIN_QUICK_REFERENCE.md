# Admin Dashboard - Quick Reference

## 🚀 5-Minute Setup

### Step 1: Deploy Database (2 minutes)
```sql
-- Run in Supabase SQL Editor
-- File: supabase/migrations/20240117_admin_dashboard.sql
```

### Step 2: Create Admin User (1 minute)
```sql
SELECT promote_to_admin('your-email@example.com');
```

### Step 3: Access Dashboard (1 minute)
```
Navigate to: /admin/dashboard
```

### Step 4: Verify (1 minute)
- Check Overview tab loads
- View statistics
- Test other tabs

---

## 📱 Dashboard Tabs

| Tab | Purpose | Key Features |
|-----|---------|--------------|
| **Overview** | Statistics & Analytics | Total bookings, revenue, popular services, recent activity |
| **Bookings** | Manage Bookings | View, search, filter, update status, delete |
| **Messages** | Contact Inbox | View, search, mark as read, delete |
| **Clients** | Client Management | View clients, activity history, statistics |
| **Payments** | Payment Verification | View, search, confirm payments, add transaction IDs |

---

## 🔑 Key Functions

### Create Admin
```sql
SELECT promote_to_admin('user@example.com');
```

### Check Role
```sql
SELECT role FROM profiles WHERE email = 'user@example.com';
```

### Remove Admin
```sql
UPDATE profiles SET role = 'user' WHERE email = 'user@example.com';
```

---

## 📊 Quick Actions

### Confirm Payment
1. Go to Payments tab
2. Filter by "Pending"
3. Click "Confirm Payment"
4. Enter transaction ID (optional)
5. Confirm

### Update Booking Status
1. Go to Bookings tab
2. Find booking
3. Tap status badge
4. Select new status

### Mark Message as Read
1. Go to Messages tab
2. Tap message to expand
3. Click "Mark as Read"

---

## 🔐 Security

### Roles
- **user** - Regular user (default)
- **admin** - Full dashboard access
- **super_admin** - Admin + future features

### Access Control
- Database-level RLS
- Automatic role checking
- Access denied for non-admins
- All actions logged

---

## 📈 Statistics Available

### Bookings
- Total bookings
- Pending/Confirmed/Completed/Cancelled
- Last 7 days
- Last 30 days
- Unique clients

### Revenue
- Total revenue
- Pending/Confirmed/Completed
- Average payment
- Last 7 days
- Last 30 days

### Services
- Top 10 popular services
- Booking counts
- Unique clients per service
- Confirmation rates

### Clients
- Total clients
- Bookings per client
- Payments per client
- Total spent
- Last activity

---

## 🔍 Search & Filter

### Bookings
- Search: Name, email, service
- Filter: All, Pending, Confirmed, Completed, Cancelled

### Messages
- Search: Name, email, subject
- Filter: All, Unread, Read

### Clients
- Search: Name, email, phone

### Payments
- Search: Name, email, reference
- Filter: All, Pending, Confirmed, Completed, Failed, Refunded

---

## 🐛 Troubleshooting

### Cannot Access Dashboard
```sql
-- Check role
SELECT role FROM profiles WHERE id = auth.uid();

-- If 'user', promote to admin
SELECT promote_to_admin('your-email@example.com');
```

### No Data Showing
- Pull to refresh
- Check database has data
- Verify RLS policies active

### Stats Not Updating
- Pull to refresh on Overview tab
- Check database views exist

---

## 📋 Daily Checklist

- [ ] Check pending bookings
- [ ] Verify pending payments
- [ ] Review unread messages
- [ ] Monitor statistics

---

## 🎯 Common Tasks

### Morning Routine
1. Open admin dashboard
2. Check Overview stats
3. Go to Payments → Pending
4. Confirm overnight payments
5. Go to Messages → Unread
6. Respond to messages
7. Go to Bookings → Pending
8. Confirm bookings

### Payment Verification
1. Check bank statement
2. Find payment by reference
3. Go to Payments tab
4. Search by reference
5. Click "Confirm Payment"
6. Enter bank transaction ID
7. Confirm

### Booking Management
1. Go to Bookings tab
2. Filter by status
3. Review booking details
4. Update status as needed
5. Contact client if required

---

## 💡 Pro Tips

1. **Use Search** - Faster than scrolling
2. **Filter First** - Narrow down results
3. **Pull to Refresh** - Get latest data
4. **Check Pending Daily** - Stay on top
5. **Use Transaction IDs** - Better tracking

---

## 📞 Quick Help

### Access URL
```
/admin/dashboard
```

### Create Admin
```sql
SELECT promote_to_admin('email@example.com');
```

### Check Audit Log
```sql
SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT 50;
```

### View All Admins
```sql
SELECT email, role FROM profiles WHERE role IN ('admin', 'super_admin');
```

---

## 🎓 Training Checklist

- [ ] Understand role system
- [ ] Know how to access dashboard
- [ ] Can navigate all tabs
- [ ] Can update booking status
- [ ] Can confirm payments
- [ ] Can mark messages as read
- [ ] Can search and filter
- [ ] Know how to refresh data
- [ ] Understand security policies
- [ ] Know troubleshooting steps

---

## ✅ Status Meanings

### Bookings
- **Pending** - Awaiting confirmation
- **Confirmed** - Booking confirmed
- **Completed** - Service delivered
- **Cancelled** - Booking cancelled

### Payments
- **Pending** - Awaiting verification
- **Confirmed** - Payment verified
- **Completed** - Service completed
- **Failed** - Payment failed
- **Refunded** - Payment refunded

### Messages
- **Unread** - New message
- **Read** - Message viewed

---

## 🚨 Important Notes

⚠️ **Security**
- Don't share admin credentials
- Only promote trusted users
- Monitor audit log regularly

⚠️ **Operations**
- Verify payments daily
- Respond to messages promptly
- Update booking statuses
- Keep clients informed

⚠️ **Data**
- Pull to refresh for latest data
- Statistics update on refresh
- No real-time updates (yet)

---

## 📖 Full Documentation

See **ADMIN_DASHBOARD.md** for complete documentation

---

**Status:** ✅ Production Ready  
**Access:** `/admin/dashboard`  
**Setup Time:** 5 minutes  
**Difficulty:** Easy  

**Let's manage your business! 📊**
