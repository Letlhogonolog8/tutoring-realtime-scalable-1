import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { getUserRole } from '../../lib/admin';
import { supabase } from '../../lib/supabase';
import Header from '../../components/Header';

interface TutorProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  specializations: string[];
  qualifications: string | null;
  experience_years: number;
  hourly_rate: number | null;
  is_active: boolean;
  profile_user_id: string | null;
}

interface Booking {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  service_category: string;
  service_type: string;
  preferred_date: string;
  preferred_time: string;
  additional_notes: string | null;
  status: string;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: COLORS.warning,
  confirmed: COLORS.success,
  completed: COLORS.primary,
  cancelled: COLORS.error,
};

export default function TutorDashboard() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingFilter, setBookingFilter] = useState<'pending' | 'confirmed' | 'all'>('pending');
  const [stats, setStats] = useState({ pending: 0, confirmed: 0, completed: 0 });
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const tutorIdRef = useRef<string | null>(null);

  const verifyTutorAccess = useCallback(async () => {
    if (!user) {
      router.replace('/auth');
      return false;
    }
    const role = await getUserRole();
    if (role !== 'tutor') {
      Alert.alert('Access Denied', 'This area is for tutors only.', [
        { text: 'OK', onPress: () => router.replace('/auth') },
      ]);
      return false;
    }
    return true;
  }, [user, router]);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const { data: profileData, error: profileError } = await supabase
        .from('tutors')
        .select('*')
        .eq('profile_user_id', user.id)
        .single();

      if (profileError || !profileData) {
        setTutorProfile(null);
        setBookings([]);
        setStats({ pending: 0, confirmed: 0, completed: 0 });
        return;
      }

      const tutor = profileData as TutorProfile;
      setTutorProfile(tutor);
      tutorIdRef.current = tutor.id;

      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .select('id, full_name, email, phone, service_category, service_type, preferred_date, preferred_time, additional_notes, status, created_at')
        .eq('assigned_tutor_id', tutor.id)
        .is('deleted_at', null)
        .order('preferred_date', { ascending: true })
        .limit(100);

      if (bookingError) {
        Alert.alert('Error', 'Failed to load bookings. Please pull down to refresh.');
        return;
      }

      const assignedBookings = (bookingData || []) as Booking[];
      setBookings(assignedBookings);
      setStats({
        pending: assignedBookings.filter((b) => b.status === 'pending').length,
        confirmed: assignedBookings.filter((b) => b.status === 'confirmed').length,
        completed: assignedBookings.filter((b) => b.status === 'completed').length,
      });
    } catch {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    }
  }, [user]);

  const init = useCallback(async () => {
    setLoading(true);
    const ok = await verifyTutorAccess();
    if (ok) await loadData();
    setLoading(false);
  }, [verifyTutorAccess, loadData]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('tutor-bookings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        (payload) => {
          const row = payload.new as Booking | undefined;
          if (!row || !tutorIdRef.current) return;
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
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

  const handleUpdateStatus = async (bookingId: string, newStatus: 'confirmed' | 'completed' | 'cancelled') => {
    const labels: Record<string, string> = {
      confirmed: 'Confirm',
      completed: 'Mark as Completed',
      cancelled: 'Cancel',
    };
    Alert.alert(
      labels[newStatus],
      `Are you sure you want to ${labels[newStatus].toLowerCase()} this booking?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: newStatus === 'cancelled' ? 'destructive' : 'default',
          onPress: async () => {
            setUpdatingId(bookingId);
            try {
              const { error } = await supabase
                .from('bookings')
                .update({ status: newStatus, updated_at: new Date().toISOString() })
                .eq('id', bookingId);

              if (error) {
                Alert.alert('Error', 'Failed to update booking status. Please try again.');
              } else {
                setBookings((prev) =>
                  prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
                );
                setStats((prev) => {
                  const old = bookings.find((b) => b.id === bookingId);
                  const updated = { ...prev };
                  if (old && old.status === 'pending') updated.pending = Math.max(0, prev.pending - 1);
                  if (old && old.status === 'confirmed') updated.confirmed = Math.max(0, prev.confirmed - 1);
                  if (newStatus === 'confirmed') updated.confirmed = prev.confirmed + 1;
                  if (newStatus === 'completed') updated.completed = prev.completed + 1;
                  return updated;
                });
              }
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  };

  const handleCall = (phone: string | null, name: string) => {
    if (!phone) {
      Alert.alert('No Phone', `No phone number on record for ${name}.`);
      return;
    }
    const cleaned = phone.replace(/\s/g, '');
    Linking.openURL(`tel:${cleaned}`).catch(() =>
      Alert.alert('Error', 'Unable to open the phone dialler.')
    );
  };

  const handleWhatsApp = (phone: string | null, name: string) => {
    if (!phone) {
      Alert.alert('No Phone', `No phone number on record for ${name}.`);
      return;
    }
    const cleaned = phone.replace(/[\s+]/g, '');
    const number = cleaned.startsWith('0') ? `27${cleaned.slice(1)}` : cleaned;
    Linking.openURL(`https://wa.me/${number}`).catch(() =>
      Alert.alert('Error', 'Unable to open WhatsApp.')
    );
  };

  const handleEmail = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() =>
      Alert.alert('Error', 'Unable to open email client.')
    );
  };

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'all') return b.status !== 'cancelled';
    return b.status === bookingFilter;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Tutor Portal" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your dashboard...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Tutor Portal" />

      <View style={styles.topBar}>
        <View style={styles.tutorBadge}>
          <Ionicons name="school" size={14} color={COLORS.white} />
          <Text style={styles.tutorBadgeText}>TUTOR</Text>
        </View>
        <Text style={styles.topBarEmail} numberOfLines={1}>{user?.email}</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.iconBtn}>
          <Ionicons name="refresh-outline" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSignOut} style={styles.iconBtn}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {tutorProfile ? (
          <View style={[styles.card, styles.profileCard]}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {tutorProfile.full_name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{tutorProfile.full_name}</Text>
              <Text style={styles.profileSub}>{tutorProfile.email}</Text>
              {tutorProfile.phone ? <Text style={styles.profileSub}>{tutorProfile.phone}</Text> : null}
            </View>
            <View style={[styles.statusBadge, { backgroundColor: tutorProfile.is_active ? COLORS.success : COLORS.error }]}>
              <Text style={styles.statusBadgeText}>{tutorProfile.is_active ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
        ) : (
          <View style={[styles.card, styles.noProfileCard]}>
            <Ionicons name="person-circle-outline" size={40} color={COLORS.mediumGray} />
            <Text style={styles.noProfileText}>Profile not linked yet. Contact your admin.</Text>
          </View>
        )}

        {tutorProfile && tutorProfile.specializations.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Specializations</Text>
            <View style={styles.tagsRow}>
              {tutorProfile.specializations.map((s) => (
                <View key={s} style={styles.tag}>
                  <Text style={styles.tagText}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {tutorProfile && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Profile Details</Text>
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Experience</Text>
                <Text style={styles.detailValue}>{tutorProfile.experience_years} yr{tutorProfile.experience_years !== 1 ? 's' : ''}</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="cash-outline" size={16} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Rate</Text>
                <Text style={styles.detailValue}>
                  {tutorProfile.hourly_rate ? `R${tutorProfile.hourly_rate}/hr` : 'Not set'}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="book-outline" size={16} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Sessions</Text>
                <Text style={styles.detailValue}>{stats.completed}</Text>
              </View>
            </View>
            {tutorProfile.qualifications ? (
              <View style={styles.qualBox}>
                <Text style={styles.qualLabel}>Qualifications</Text>
                <Text style={styles.qualValue}>{tutorProfile.qualifications}</Text>
              </View>
            ) : null}
            {tutorProfile.bio ? (
              <View style={styles.qualBox}>
                <Text style={styles.qualLabel}>Bio</Text>
                <Text style={styles.qualValue}>{tutorProfile.bio}</Text>
              </View>
            ) : null}
          </View>
        )}

        <View style={styles.statRow}>
          <View style={[styles.statTile, { borderTopColor: COLORS.warning }]}>
            <Text style={styles.statNumber}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={[styles.statTile, { borderTopColor: COLORS.success }]}>
            <Text style={styles.statNumber}>{stats.confirmed}</Text>
            <Text style={styles.statLabel}>Confirmed</Text>
          </View>
          <View style={[styles.statTile, { borderTopColor: COLORS.primary }]}>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Assigned Bookings</Text>

          <View style={styles.filterRow}>
            {(['pending', 'confirmed', 'all'] as const).map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.filterPill, bookingFilter === f && styles.filterPillActive]}
                onPress={() => setBookingFilter(f)}
              >
                <Text style={[styles.filterPillText, bookingFilter === f && styles.filterPillTextActive]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredBookings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={32} color={COLORS.mediumGray} />
              <Text style={styles.emptyText}>No {bookingFilter !== 'all' ? bookingFilter : 'assigned'} bookings</Text>
            </View>
          ) : (
            filteredBookings.map((b) => (
              <View key={b.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <Text style={styles.bookingName}>{b.full_name}</Text>
                  <View style={[styles.statusPill, { backgroundColor: (STATUS_COLORS[b.status] || COLORS.mediumGray) + '22' }]}>
                    <Text style={[styles.statusPillText, { color: STATUS_COLORS[b.status] || COLORS.mediumGray }]}>
                      {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.bookingService}>{b.service_category} — {b.service_type}</Text>

                <View style={styles.bookingMeta}>
                  <Ionicons name="calendar-outline" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.bookingMetaText}>{formatDate(b.preferred_date)} at {b.preferred_time}</Text>
                </View>

                <View style={styles.bookingMeta}>
                  <Ionicons name="mail-outline" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.bookingMetaText}>{b.email}</Text>
                </View>

                {b.additional_notes ? (
                  <Text style={styles.bookingNotes} numberOfLines={2}>{b.additional_notes}</Text>
                ) : null}

                <View style={styles.contactRow}>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => handleCall(b.phone, b.full_name)}
                  >
                    <Ionicons name="call-outline" size={15} color={COLORS.primary} />
                    <Text style={styles.contactBtnText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => handleWhatsApp(b.phone, b.full_name)}
                  >
                    <Ionicons name="logo-whatsapp" size={15} color={COLORS.success} />
                    <Text style={[styles.contactBtnText, { color: COLORS.success }]}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => handleEmail(b.email)}
                  >
                    <Ionicons name="mail-outline" size={15} color={COLORS.accent} />
                    <Text style={[styles.contactBtnText, { color: COLORS.accent }]}>Email</Text>
                  </TouchableOpacity>
                </View>

                {updatingId === b.id ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: SPACING.sm }} />
                ) : (
                  <View style={styles.actionRow}>
                    {b.status === 'pending' && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: COLORS.success + '18', borderColor: COLORS.success }]}
                        onPress={() => handleUpdateStatus(b.id, 'confirmed')}
                      >
                        <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.success} />
                        <Text style={[styles.actionBtnText, { color: COLORS.success }]}>Confirm</Text>
                      </TouchableOpacity>
                    )}
                    {b.status === 'confirmed' && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: COLORS.primary + '18', borderColor: COLORS.primary }]}
                        onPress={() => handleUpdateStatus(b.id, 'completed')}
                      >
                        <Ionicons name="ribbon-outline" size={14} color={COLORS.primary} />
                        <Text style={[styles.actionBtnText, { color: COLORS.primary }]}>Mark Completed</Text>
                      </TouchableOpacity>
                    )}
                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: COLORS.error + '18', borderColor: COLORS.error }]}
                        onPress={() => handleUpdateStatus(b.id, 'cancelled')}
                      >
                        <Ionicons name="close-circle-outline" size={14} color={COLORS.error} />
                        <Text style={[styles.actionBtnText, { color: COLORS.error }]}>Cancel</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.offWhite },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.sm },
  loadingText: { color: COLORS.textSecondary, fontSize: 14 },
  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.md, paddingBottom: SPACING.xxl, gap: SPACING.md },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  tutorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  tutorBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  topBarEmail: { flex: 1, color: COLORS.mediumGray, fontSize: 12 },
  iconBtn: { padding: SPACING.xs },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: COLORS.white, fontSize: 22, fontWeight: '700' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  profileSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  statusBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: '600' },

  noProfileCard: { alignItems: 'center', gap: SPACING.sm },
  noProfileText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  tag: {
    backgroundColor: COLORS.primary + '18',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  tagText: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },

  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.sm,
  },
  detailItem: { alignItems: 'center', gap: 4 },
  detailLabel: { fontSize: 11, color: COLORS.textSecondary },
  detailValue: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },

  qualBox: { marginTop: SPACING.sm },
  qualLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600', marginBottom: 2 },
  qualValue: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 18 },

  statRow: { flexDirection: 'row', gap: SPACING.sm },
  statTile: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderTopWidth: 3,
    ...SHADOWS.small,
  },
  statNumber: { fontSize: 26, fontWeight: '800', color: COLORS.textPrimary },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },

  filterRow: { flexDirection: 'row', gap: SPACING.xs, marginBottom: SPACING.md },
  filterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.lightGray,
  },
  filterPillActive: { backgroundColor: COLORS.primary },
  filterPillText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  filterPillTextActive: { color: COLORS.white },

  emptyBox: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.lg },
  emptyText: { color: COLORS.textSecondary, fontSize: 13 },

  bookingCard: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: 4,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  bookingName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  bookingService: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  bookingMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bookingMetaText: { fontSize: 12, color: COLORS.textSecondary },
  bookingNotes: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 4 },
  statusPill: { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: BORDER_RADIUS.full },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  contactRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.offWhite,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
    flexWrap: 'wrap',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
