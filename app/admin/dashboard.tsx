import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Header from '../../components/Header';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { checkIsAdmin, getUserRole } from '../../lib/admin';
import AdminOverview from '../../components/admin/AdminOverview';
import AdminBookings from '../../components/admin/AdminBookings';
import AdminMessages from '../../components/admin/AdminMessages';
import AdminClients from '../../components/admin/AdminClients';
import AdminPayments from '../../components/admin/AdminPayments';
import AdminTutors from '../../components/admin/AdminTutors';
import AdminSettings from '../../components/admin/AdminSettings';

type TabType = 'overview' | 'bookings' | 'messages' | 'clients' | 'payments' | 'tutors' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('user');

  const checkAdminAccess = useCallback(async () => {
    if (!user) {
      router.replace('/auth');
      return;
    }

    setLoading(true);
    const [adminStatus, role] = await Promise.all([
      checkIsAdmin(),
      getUserRole(),
    ]);
    
    setIsAdmin(adminStatus);
    setUserRole(role);

    if (!adminStatus) {
      Alert.alert(
        'Access Denied',
        'You do not have permission to access the admin dashboard.',
        [{ text: 'OK', onPress: () => router.replace('/') }]
      );
    }
    setLoading(false);
  }, [router, user]);

  useEffect(() => {
    checkAdminAccess();
  }, [checkAdminAccess]);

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

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Admin Dashboard" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Verifying access...</Text>
        </View>
      </View>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Header title="Admin Dashboard" />
      
      {/* Admin Header */}
      <View style={styles.adminHeader}>
        <View style={styles.adminInfo}>
          <View style={styles.adminBadge}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.white} />
            <Text style={styles.adminBadgeText}>
              ADMIN
            </Text>
          </View>
          <Text style={styles.adminEmail}>{user?.email}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={checkAdminAccess} style={styles.headerActionBtn}>
            <Ionicons name="refresh-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut} style={styles.headerActionBtn}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Navigation */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabScroll}
        contentContainerStyle={styles.tabScrollContent}
      >
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.tabActive]}
          onPress={() => setActiveTab('overview')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="stats-chart"
            size={18}
            color={activeTab === 'overview' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'overview' && styles.tabTextActive]}>
            Overview
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'bookings' && styles.tabActive]}
          onPress={() => setActiveTab('bookings')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="calendar"
            size={18}
            color={activeTab === 'bookings' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'bookings' && styles.tabTextActive]}>
            Bookings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'messages' && styles.tabActive]}
          onPress={() => setActiveTab('messages')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="mail"
            size={18}
            color={activeTab === 'messages' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'messages' && styles.tabTextActive]}>
            Messages
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'clients' && styles.tabActive]}
          onPress={() => setActiveTab('clients')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="people"
            size={18}
            color={activeTab === 'clients' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'clients' && styles.tabTextActive]}>
            Clients
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'payments' && styles.tabActive]}
          onPress={() => setActiveTab('payments')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="card"
            size={18}
            color={activeTab === 'payments' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'payments' && styles.tabTextActive]}>
            Payments
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'tutors' && styles.tabActive]}
          onPress={() => setActiveTab('tutors')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="school"
            size={18}
            color={activeTab === 'tutors' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'tutors' && styles.tabTextActive]}>
            Tutors
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'settings' && styles.tabActive]}
          onPress={() => setActiveTab('settings')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="settings"
            size={18}
            color={activeTab === 'settings' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'settings' && styles.tabTextActive]}>
            Settings
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Tab Content */}
      <View style={styles.content}>
        {activeTab === 'overview' && <AdminOverview />}
        {activeTab === 'bookings' && <AdminBookings />}
        {activeTab === 'messages' && <AdminMessages />}
        {activeTab === 'clients' && <AdminClients />}
        {activeTab === 'payments' && <AdminPayments />}
        {activeTab === 'tutors' && <AdminTutors />}
        {activeTab === 'settings' && <AdminSettings />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.offWhite },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  loadingText: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm },
  
  adminHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  adminInfo: { flex: 1 },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  adminBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.white, letterSpacing: 0.5 },
  adminEmail: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerActionBtn: { padding: 8 },
  
  tabScroll: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray, flexShrink: 0, maxHeight: 52 },
  tabScrollContent: { paddingHorizontal: SPACING.sm, flexDirection: 'row', alignItems: 'center' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary },
  
  content: { flex: 1 },
});
