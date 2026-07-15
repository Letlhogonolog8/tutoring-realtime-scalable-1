# 🚀 Quick Start Guide - New Admin Features

## ⚡ Installation (2 minutes)

### Step 1: Install Dependencies
```bash
cd tutoring-realtime-scalable-1
npm install
```

This will install the new `expo-sharing` package needed for file exports.

### Step 2: Start the App
```bash
npx expo start
```

### Step 3: Test on Device
- Press `a` for Android
- Press `i` for iOS
- **Note:** Export functionality requires a physical device or emulator (won't work on web)

---

## ✅ What's New

### 1. Export to CSV (Bookings Tab)
**Location:** Bookings tab → Download icon (top right)

**What it does:**
- Exports all bookings (respects current filters)
- Creates CSV file with all booking details
- Opens share dialog to save/email file

**Try it:**
1. Go to Bookings tab
2. Tap download icon
3. Wait 2-3 seconds
4. Choose where to save file

---

### 2. Bulk Operations (Bookings Tab)
**Location:** Bookings tab → Checkmark-done icon (top right)

**What it does:**
- Select multiple bookings at once
- Bulk confirm bookings
- Bulk delete bookings

**Try it:**
1. Go to Bookings tab
2. Tap checkmark-done icon (enters selection mode)
3. Tap 2-3 bookings to select them
4. Tap "Confirm" button at bottom
5. Confirm in dialog
6. See success message
7. Tap X icon to exit selection mode

---

### 3. Audit Log (Settings Tab)
**Location:** Settings tab → Audit Log tab

**What it does:**
- Shows last 100 admin actions
- Displays who did what and when
- Shows before/after values for changes

**Try it:**
1. Go to Settings tab
2. Tap "Audit Log" tab
3. Scroll through recent actions
4. Tap any entry to see details
5. Use search to filter

---

### 4. User Management (Settings Tab)
**Location:** Settings tab → User Management tab

**What it does:**
- View all users
- Change user roles (Super Admin only)
- View system statistics

**Try it:**
1. Go to Settings tab
2. Tap "User Management" tab
3. Search for a user
4. Tap user to expand
5. Tap role button to change role

---

## 🧪 Quick Test Checklist

### Test Export (2 minutes)
- [ ] Open Bookings tab
- [ ] Tap download icon
- [ ] See "exporting" indicator
- [ ] Share dialog appears
- [ ] File can be saved/shared

### Test Bulk Operations (3 minutes)
- [ ] Open Bookings tab
- [ ] Tap checkmark-done icon
- [ ] Selection mode activates
- [ ] Tap 2 bookings to select
- [ ] See checkboxes and blue borders
- [ ] Tap "Select All" button
- [ ] All bookings selected
- [ ] Tap "Clear" button
- [ ] Selection cleared
- [ ] Select 2 bookings again
- [ ] Tap "Confirm" button
- [ ] Confirm in dialog
- [ ] See success message
- [ ] Bookings updated
- [ ] Tap X icon to exit

### Test Audit Log (2 minutes)
- [ ] Open Settings tab
- [ ] Tap "Audit Log" tab
- [ ] See list of actions
- [ ] Tap an entry
- [ ] Details expand
- [ ] See old/new values
- [ ] Use search box
- [ ] Results filter
- [ ] Pull down to refresh

### Test User Management (2 minutes)
- [ ] Open Settings tab
- [ ] Tap "User Management" tab
- [ ] See user list
- [ ] Use search box
- [ ] Tap a user
- [ ] User expands
- [ ] See role buttons
- [ ] Tap a role button
- [ ] Confirm change
- [ ] See success message

---

## 🎯 Feature Comparison

| Feature | Before | After | Time Saved |
|---------|--------|-------|------------|
| Export bookings | Manual copy-paste | One-tap CSV | 5 min → 5 sec |
| Confirm 10 bookings | 10 × 30 sec = 5 min | 1 × 10 sec | 5 min → 10 sec |
| Check admin actions | Manual tracking | Instant log | N/A → Instant |
| Change user role | Database query | One tap | 2 min → 5 sec |

---

## 💡 Pro Tips

### Export Tips
- Apply filters before exporting (status, search)
- Export creates filename with date: `bookings_pending_2024-01-15.csv`
- Can export up to 1000 records at once
- File opens in your device's share menu

### Bulk Operations Tips
- Use "Select All" for quick selection
- Selection count shown in "Clear" button
- Can't change status while in selection mode
- Exit selection mode to use normal features

### Audit Log Tips
- Search by action name (e.g., "update", "delete")
- Search by resource type (e.g., "booking", "payment")
- Tap entry to see full details
- Pull down to refresh and see latest actions

### User Management Tips
- Only Super Admins can change roles
- Regular Admins see "restricted" message
- Role changes are logged in audit log
- Changes take effect immediately

---

## 🐛 Troubleshooting

### Export not working
**Problem:** Tap download icon, nothing happens

**Solutions:**
1. Check you're on a physical device (not web)
2. Run `npm install` to ensure expo-sharing is installed
3. Restart the app
4. Check device storage permissions

---

### Bulk operations slow
**Problem:** Bulk confirm takes a long time

**Expected:** This is normal! Operations run sequentially for safety.

**Tips:**
- Select fewer items for faster processing
- Wait for success message
- Don't close app during processing

---

### Audit log empty
**Problem:** Audit Log tab shows "No audit logs"

**Solutions:**
1. Perform an admin action (update booking status)
2. Check database migration ran successfully
3. Refresh the audit log (pull down)

---

### Can't change user roles
**Problem:** "User management is restricted to Super Admins only"

**Solution:** You need Super Admin role. Ask another Super Admin to promote you, or run this SQL in Supabase:

```sql
UPDATE profiles 
SET role = 'super_admin' 
WHERE email = 'your-email@example.com';
```

---

## 📱 Screenshots Guide

### Export Button
Look for: **Download icon** (⬇️) in top right of Bookings tab

### Selection Mode Button
Look for: **Checkmark-done icon** (✓✓) in top right of Bookings tab

### Bulk Actions Bar
Look for: **4 buttons at bottom** when in selection mode:
- Select All
- Clear (X)
- Confirm
- Delete

### Audit Log Tab
Look for: **Two tabs** in Settings:
- User Management
- Audit Log

---

## 🎓 Video Tutorial (Coming Soon)

We'll create video tutorials showing:
1. How to export bookings
2. How to use bulk operations
3. How to review audit log
4. How to manage user roles

---

## ✅ Success Indicators

You'll know it's working when:

**Export:**
- ✅ Download icon appears in Bookings tab
- ✅ Tapping it shows loading indicator
- ✅ Share dialog opens with CSV file
- ✅ File can be saved/emailed

**Bulk Operations:**
- ✅ Checkmark-done icon appears in Bookings tab
- ✅ Tapping it shows bulk action bar
- ✅ Tapping bookings shows checkboxes
- ✅ Selected bookings have blue border
- ✅ Bulk actions work and show success message

**Audit Log:**
- ✅ Audit Log tab appears in Settings
- ✅ Shows list of recent actions
- ✅ Entries can be expanded
- ✅ Search filters results
- ✅ Pull to refresh works

**User Management:**
- ✅ User Management tab appears in Settings
- ✅ Shows list of all users
- ✅ Users can be expanded
- ✅ Role buttons appear (Super Admin only)
- ✅ Role changes work and show success

---

## 🚀 You're Ready!

All features are now installed and ready to use. Start with the Quick Test Checklist above to verify everything works.

**Need help?** Check the troubleshooting section or refer to `PRIORITY_FEATURES_COMPLETE.md` for detailed documentation.

**Happy managing!** 🎉
