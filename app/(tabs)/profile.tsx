import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, IMAGES } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { getUserPaymentHistory, formatCurrency, getPaymentStatusColor } from '../../lib/payments';
import { checkIsAdmin } from '../../lib/admin';
import { subscribeToRealtimeTables } from '../../lib/realtime';
import DocumentManager from '../../components/DocumentManager';
import DocumentUpload from '../../components/DocumentUpload';
import UserDashboard from '../../components/UserDashboard';
import { useRouter } from 'expo-router';

interface Booking {
  id: string;
  service_category: string;
  service_type: string;
  preferred_date: string;
  preferred_time: string;
  status: string;
  created_at: string;
}

interface PaymentHistoryItem {
  id: string;
  booking_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: string;
  payment_reference: string;
  created_at: string;
  service_type: string;
  service_category: string;
  preferred_date: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: COLORS.warning,
  confirmed: COLORS.success,
  completed: COLORS.primary,
  cancelled: COLORS.error,
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  failed: 'Failed',
  refunded: 'Refunded',
};

export default function ProfileScreen() {
  const { user, profile, signOut, updateProfile, refreshProfile } = useAuth();
  const router = useRouter();
  const [editMode, setEditMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsCapped, setBookingsCapped] = useState(false);
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [paymentsCapped, setPaymentsCapped] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'bookings' | 'payments' | 'documents'>('profile');
  const [isAdmin, setIsAdmin] = useState(false);
  const [documentKey, setDocumentKey] = useState(0);
  const paymentsLoadedRef = useRef(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setUsername(profile.username || '');
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      checkIsAdmin().then(setIsAdmin);
    } else {
      paymentsLoadedRef.current = false;
      setPayments([]);
      setBookings([]);
    }
  }, [user]);

  const BOOKING_LIMIT = 20;

  const fetchBookings = useCallback(async () => {
    if (!user) return;
    setLoadingBookings(true);
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('id, service_category, service_type, preferred_date, preferred_time, status, created_at')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(BOOKING_LIMIT + 1);
      if (data && !error) {
        const capped = data.length > BOOKING_LIMIT;
        setBookingsCapped(capped);
        setBookings((capped ? data.slice(0, BOOKING_LIMIT) : data) as Booking[]);
      }
    } catch (err) {
      // silent fail
    }
    setLoadingBookings(false);
  }, [user]);

  const PAYMENT_LIMIT = 20;

  const fetchPayments = useCallback(async (force = false) => {
    if (!user) return;
    if (!force && paymentsLoadedRef.current) return;
    setLoadingPayments(true);
    try {
      const { data, error } = await supabase
        .from('payment_history')
        .select('id, booking_id, amount, currency, payment_method, status, payment_reference, created_at, service_type, service_category, preferred_date')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(PAYMENT_LIMIT + 1);
      if (data && !error) {
        const capped = data.length > PAYMENT_LIMIT;
        setPaymentsCapped(capped);
        setPayments((capped ? data.slice(0, PAYMENT_LIMIT) : data) as PaymentHistoryItem[]);
        paymentsLoadedRef.current = true;
      }
    } catch (err) {
      // silent fail
    }
    setLoadingPayments(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      if (activeTab === 'bookings') {
        fetchBookings();
        fetchPayments();
      } else if (activeTab === 'payments') {
        fetchPayments();
      }
    }
  }, [user, activeTab, fetchBookings, fetchPayments]);

  useEffect(() => {
    if (!user) {
      return;
    }

    return subscribeToRealtimeTables(
      `profile-realtime-${user.id}`,
      [
        { table: 'bookings', filter: `user_id=eq.${user.id}` },
        { table: 'payments', filter: `user_id=eq.${user.id}` },
        { table: 'documents', filter: `user_id=eq.${user.id}` },
      ],
      () => {
        fetchBookings();
        fetchPayments(true);
        setDocumentKey((current) => current + 1);
      }
    );
  }, [user, fetchBookings, fetchPayments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    if (activeTab === 'bookings') {
      await Promise.all([fetchBookings(), fetchPayments(true)]);
    } else if (activeTab === 'payments') {
      await fetchPayments(true);
    } else if (activeTab === 'documents') {
      setDocumentKey((current) => current + 1);
    }
    setRefreshing(false);
  };

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full name');
      return;
    }
    setSaving(true);
    const { error } = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
      username: username.trim().toLowerCase(),
    });
    if (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } else {
      Alert.alert('Success', 'Your profile has been updated.');
      setEditMode(false);
    }
    setSaving(false);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/auth');
        },
      },
    ]);
  };

  // Not logged in — redirect to landing page
  if (!user) {
    return (
      <View style={styles.container}>
        <Header title="My Profile" />
        <View style={styles.notLoggedIn}>
          <View style={styles.notLoggedInIcon}>
            <Ionicons name="person-circle-outline" size={80} color={COLORS.mediumGray} />
          </View>
          <Text style={styles.notLoggedInTitle}>You're not signed in</Text>
          <Text style={styles.notLoggedInDesc}>
            Sign in to access your profile, track bookings, and manage your account.
          </Text>
          <TouchableOpacity
            style={styles.signInPromptBtn}
            onPress={() => router.replace('/auth')}
            activeOpacity={0.8}
          >
            <Ionicons name="log-in-outline" size={20} color={COLORS.white} />
            <Text style={styles.signInPromptText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const displayName = profile?.full_name || user.email?.split('@')[0] || 'User';
  const initials = displayName.split(' ').map((n: string) => n.charAt(0)).join('').toUpperCase().slice(0, 2);

  return (
    <View style={styles.container}>
      <Header title="My Profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Profile Header Card */}
        <View style={styles.profileHeader}>
          <View style={styles.profileBg} />
          <View style={styles.profileAvatarSection}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>{initials}</Text>
            </View>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            {profile?.phone ? (
              <View style={styles.profilePhoneRow}>
                <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                <Text style={styles.profilePhone}>{profile.phone}</Text>
              </View>
            ) : null}
            <View style={styles.memberBadge}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.primary} />
              <Text style={styles.memberText}>Member since {new Date(user?.created_at ?? user?.confirmed_at ?? Date.now()).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })}</Text>
            </View>
          </View>
        </View>

        {/* User Dashboard Summary */}
        <UserDashboard refreshTick={documentKey} />

        {/* Tab Switcher */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'profile' && styles.tabActive]}
            onPress={() => setActiveTab('profile')}
            activeOpacity={0.7}
          >
            <Ionicons name="person-outline" size={18} color={activeTab === 'profile' ? COLORS.primary : COLORS.textSecondary} />
            <Text style={[styles.tabText, activeTab === 'profile' && styles.tabTextActive]}>Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'bookings' && styles.tabActive]}
            onPress={() => setActiveTab('bookings')}
            activeOpacity={0.7}
          >
            <Ionicons name="calendar-outline" size={18} color={activeTab === 'bookings' ? COLORS.primary : COLORS.textSecondary} />
            <Text style={[styles.tabText, activeTab === 'bookings' && styles.tabTextActive]}>Bookings</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'payments' && styles.tabActive]}
            onPress={() => setActiveTab('payments')}
            activeOpacity={0.7}
          >
            <Ionicons name="card-outline" size={18} color={activeTab === 'payments' ? COLORS.primary : COLORS.textSecondary} />
            <Text style={[styles.tabText, activeTab === 'payments' && styles.tabTextActive]}>Payments</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'documents' && styles.tabActive]}
            onPress={() => setActiveTab('documents')}
            activeOpacity={0.7}
          >
            <Ionicons name="folder-outline" size={18} color={activeTab === 'documents' ? COLORS.primary : COLORS.textSecondary} />
            <Text style={[styles.tabText, activeTab === 'documents' && styles.tabTextActive]}>Documents</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              {!editMode ? (
                <TouchableOpacity onPress={() => setEditMode(true)} style={styles.editBtn}>
                  <Ionicons name="create-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {editMode ? (
              <View style={styles.editForm}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter your full name"
                  placeholderTextColor={COLORS.mediumGray}
                />
                <Text style={styles.label}>Username</Text>
                <TextInput
                  style={styles.input}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="your_username"
                  placeholderTextColor={COLORS.mediumGray}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="084 000 0000"
                  placeholderTextColor={COLORS.mediumGray}
                  keyboardType="phone-pad"
                />
                <Text style={styles.label}>Email</Text>
                <View style={styles.readOnlyField}>
                  <Ionicons name="lock-closed-outline" size={14} color={COLORS.mediumGray} />
                  <Text style={styles.readOnlyText}>{user.email}</Text>
                </View>
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => {
                      setEditMode(false);
                      setFullName(profile?.full_name || '');
                      setPhone(profile?.phone || '');
                      setUsername(profile?.username || '');
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    onPress={handleSaveProfile}
                    disabled={saving}
                    activeOpacity={0.8}
                  >
                    {saving ? (
                      <ActivityIndicator color={COLORS.white} size="small" />
                    ) : (
                      <>
                        <Ionicons name="checkmark" size={18} color={COLORS.white} />
                        <Text style={styles.saveBtnText}>Save Changes</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.infoCards}>
                <View style={styles.infoCard}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name="person-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Full Name</Text>
                    <Text style={styles.infoValue}>{profile?.full_name || 'Not set'}</Text>
                  </View>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name="at-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Username</Text>
                    <Text style={styles.infoValue}>{profile?.username || 'Not set'}</Text>
                  </View>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Email</Text>
                    <Text style={styles.infoValue}>{user.email}</Text>
                  </View>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name="call-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Phone</Text>
                    <Text style={styles.infoValue}>{profile?.phone || 'Not set'}</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Account Actions */}
            <View style={styles.accountSection}>
              <Text style={styles.sectionTitle}>Account</Text>
              {isAdmin && (
                <TouchableOpacity style={styles.accountItem} onPress={() => router.push('/admin/dashboard')} activeOpacity={0.7}>
                  <View style={[styles.accountIconWrap, { backgroundColor: COLORS.primary + '18' }]}>
                    <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.accountContent}>
                    <Text style={styles.accountItemTitle}>Admin Dashboard</Text>
                    <Text style={styles.accountItemDesc}>Manage bookings, clients & payments</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.mediumGray} />
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.accountItem} onPress={handleSignOut} activeOpacity={0.7}>
                <View style={[styles.accountIconWrap, { backgroundColor: COLORS.error + '12' }]}>
                  <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
                </View>
                <View style={styles.accountContent}>
                  <Text style={styles.accountItemTitle}>Sign Out</Text>
                  <Text style={styles.accountItemDesc}>Sign out of your account</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.mediumGray} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Booking History</Text>
            {loadingBookings ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading bookings...</Text>
              </View>
            ) : bookings.length > 0 ? (
              bookings.map((booking) => (
                <View key={booking.id} style={styles.bookingCard}>
                  <View style={styles.bookingHeader}>
                    <View style={styles.bookingServiceWrap}>
                      <Ionicons name="briefcase-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.bookingService}>{booking.service_type}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[booking.status] || COLORS.mediumGray) + '18' }]}>
                      <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[booking.status] || COLORS.mediumGray }]} />
                      <Text style={[styles.statusText, { color: STATUS_COLORS[booking.status] || COLORS.mediumGray }]}>
                        {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.bookingDetails}>
                    <View style={styles.bookingDetailRow}>
                      <Ionicons name="folder-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.bookingDetailText}>{booking.service_category}</Text>
                    </View>
                    <View style={styles.bookingDetailRow}>
                      <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.bookingDetailText}>{booking.preferred_date} at {booking.preferred_time}</Text>
                    </View>
                    <View style={styles.bookingDetailRow}>
                      <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.bookingDetailText}>
                        Booked {new Date(booking.created_at).toLocaleDateString('en-ZA')}
                      </Text>
                    </View>
                    <View style={styles.bookingDetailRow}>
                      <Ionicons name="card-outline" size={14} color={COLORS.textSecondary} />
                      {payments.find((payment) => payment.booking_id === booking.id) ? (
                        <Text
                          style={[
                            styles.bookingDetailText,
                            {
                              color: getPaymentStatusColor(
                                (payments.find((payment) => payment.booking_id === booking.id)?.status || 'pending') as any
                              ),
                              fontWeight: '700',
                            },
                          ]}
                        >
                          Payment: {PAYMENT_STATUS_LABELS[payments.find((payment) => payment.booking_id === booking.id)?.status || 'pending'] || 'Pending'}
                        </Text>
                      ) : (
                        <Text style={styles.bookingDetailText}>Payment: Not started</Text>
                      )}
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyBookings}>
                <Ionicons name="calendar-outline" size={56} color={COLORS.mediumGray} />
                <Text style={styles.emptyTitle}>No Bookings Yet</Text>
                <Text style={styles.emptyDesc}>
                  Your booking history will appear here once you make your first booking.
                </Text>
              </View>
            )}
            {bookingsCapped && (
              <View style={styles.cappedNote}>
                <Ionicons name="information-circle-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.cappedNoteText}>Showing your 20 most recent bookings</Text>
              </View>
            )}
          </View>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment History</Text>
            {loadingPayments ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading payments...</Text>
              </View>
            ) : payments.length > 0 ? (
              payments.map((payment) => (
                <View key={payment.id} style={styles.paymentCard}>
                  <View style={styles.paymentHeader}>
                    <View style={styles.paymentServiceWrap}>
                      <Ionicons name="card-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.paymentService}>{payment.service_type}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getPaymentStatusColor(payment.status as any) + '18' }]}>
                      <View style={[styles.statusDot, { backgroundColor: getPaymentStatusColor(payment.status as any) }]} />
                      <Text style={[styles.statusText, { color: getPaymentStatusColor(payment.status as any) }]}>
                        {PAYMENT_STATUS_LABELS[payment.status] || payment.status}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.paymentAmount}>
                    <Text style={styles.paymentAmountValue}>{formatCurrency(payment.amount, payment.currency)}</Text>
                  </View>
                  <View style={styles.paymentDetails}>
                    <View style={styles.paymentDetailRow}>
                      <Ionicons name="receipt-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.paymentDetailText}>Ref: {payment.payment_reference}</Text>
                    </View>
                    <View style={styles.paymentDetailRow}>
                      <Ionicons name="wallet-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.paymentDetailText}>{payment.payment_method.toUpperCase()}</Text>
                    </View>
                    <View style={styles.paymentDetailRow}>
                      <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.paymentDetailText}>
                        {new Date(payment.created_at).toLocaleDateString('en-ZA')}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyBookings}>
                <Ionicons name="card-outline" size={56} color={COLORS.mediumGray} />
                <Text style={styles.emptyTitle}>No Payments Yet</Text>
                <Text style={styles.emptyDesc}>
                  Your payment history will appear here once you make your first payment.
                </Text>
              </View>
            )}
            {paymentsCapped && (
              <View style={styles.cappedNote}>
                <Ionicons name="information-circle-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.cappedNoteText}>Showing your 20 most recent payments</Text>
              </View>
            )}
          </View>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Documents</Text>
              <DocumentUpload onUploadComplete={() => setDocumentKey((k) => k + 1)} />
            </View>
            <DocumentManager key={documentKey} />
          </View>
        )}

        <Footer />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.offWhite },
  // Not logged in
  notLoggedIn: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  notLoggedInIcon: { marginBottom: SPACING.md },
  notLoggedInTitle: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center' },
  notLoggedInDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginTop: 8, marginBottom: SPACING.lg },
  signInPromptBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 28, paddingVertical: 16, borderRadius: BORDER_RADIUS.md, gap: 8 },
  signInPromptText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  // Profile Header
  profileHeader: { position: 'relative' },
  profileBg: { height: 80, backgroundColor: COLORS.primaryDark },
  profileAvatarSection: { alignItems: 'center', marginTop: -40, paddingBottom: SPACING.lg },
  profileAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: COLORS.white, ...SHADOWS.medium },
  profileAvatarText: { color: COLORS.white, fontSize: 28, fontWeight: '900' },
  profileName: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, marginTop: SPACING.sm },
  profileEmail: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  profilePhoneRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  profilePhone: { fontSize: 13, color: COLORS.textSecondary },
  memberBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: BORDER_RADIUS.full, gap: 6, marginTop: SPACING.sm },
  memberText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  // Tabs
  tabRow: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary },
  // Section
  section: { padding: SPACING.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editBtnText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  // Info Cards
  infoCards: { gap: 10 },
  infoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, gap: 12, ...SHADOWS.small },
  infoIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary + '10', justifyContent: 'center', alignItems: 'center' },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '600', marginTop: 2 },
  // Edit Form
  editForm: {},
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 6, marginTop: SPACING.md },
  input: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 14, fontSize: 15, color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.lightGray },
  readOnlyField: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.lightGray, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 14, gap: 8 },
  readOnlyText: { fontSize: 15, color: COLORS.textSecondary },
  editActions: { flexDirection: 'row', gap: 12, marginTop: SPACING.lg },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: COLORS.lightGray, alignItems: 'center' },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  saveBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: BORDER_RADIUS.md, gap: 6 },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  // Account
  accountSection: { marginTop: SPACING.xl },
  accountItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, gap: 12, marginTop: SPACING.sm, ...SHADOWS.small },
  accountIconWrap: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  accountContent: { flex: 1 },
  accountItemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  accountItemDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  // Bookings
  loadingContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  loadingText: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.small },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  bookingServiceWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  bookingService: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: BORDER_RADIUS.full, gap: 4 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  bookingDetails: { gap: 6 },
  bookingDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bookingDetailText: { fontSize: 13, color: COLORS.textSecondary },
  emptyBookings: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, lineHeight: 20, paddingHorizontal: SPACING.lg },
  
  // Payments
  paymentCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.small },
  paymentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  paymentServiceWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  paymentService: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  paymentAmount: { marginBottom: SPACING.sm },
  paymentAmountValue: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  paymentDetails: { gap: 6 },
  paymentDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paymentDetailText: { fontSize: 13, color: COLORS.textSecondary },

  cappedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
  },
  cappedNoteText: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic' },
});
