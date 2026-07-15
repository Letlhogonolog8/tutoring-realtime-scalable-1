import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import AdminAuditLog from './AdminAuditLog';

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

export default function AdminSettings() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'audit'>('users');

  const loadUsers = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && data) {
      setUsers(data as UserProfile[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    Alert.alert(
      'Change User Role',
      `Change this user's role to ${newRole}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            const { error } = await supabase
              .from('profiles')
              .update({ role: newRole })
              .eq('id', userId);

            if (error) {
              Alert.alert('Error', error.message);
            } else {
              Alert.alert('Success', 'User role updated');
              loadUsers();
            }
          },
        },
      ]
    );
  };

  const filteredUsers = users.filter(
    (u) =>
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Tab Selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Ionicons
            name="people"
            size={18}
            color={activeTab === 'users' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            User Management
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'audit' && styles.tabActive]}
          onPress={() => setActiveTab('audit')}
        >
          <Ionicons
            name="document-text"
            size={18}
            color={activeTab === 'audit' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'audit' && styles.tabTextActive]}>
            Audit Log
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'audit' ? (
        <AdminAuditLog />
      ) : (
        <>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="people" size={20} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>User Management</Text>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.mediumGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            placeholderTextColor={COLORS.mediumGray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <Text style={styles.userCount}>
          {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
        </Text>

        {filteredUsers.map((user) => (
          <View key={user.id} style={styles.userCard}>
            <TouchableOpacity
              style={styles.userHeader}
              onPress={() =>
                setExpandedUserId(expandedUserId === user.id ? null : user.id)
              }
              activeOpacity={0.7}
            >
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>
                  {user.full_name?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.full_name || 'No name'}</Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
              <View style={[styles.roleBadge, getRoleBadgeStyle(user.role)]}>
                <Text style={styles.roleBadgeText}>{user.role}</Text>
              </View>
              <Ionicons
                name={expandedUserId === user.id ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            {expandedUserId === user.id && user.role !== 'admin' && (
              <View style={styles.userActions}>
                <Text style={styles.actionsLabel}>Change Role:</Text>
                <View style={styles.roleButtons}>
                  {['student', 'tutor'].map((role) => (
                    <TouchableOpacity
                      key={role}
                      style={[
                        styles.roleButton,
                        user.role === role && styles.roleButtonActive,
                      ]}
                      onPress={() => handleRoleChange(user.id, role)}
                      disabled={user.role === role}
                    >
                      <Text
                        style={[
                          styles.roleButtonText,
                          user.role === role && styles.roleButtonTextActive,
                        ]}
                      >
                        {role}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* System Info Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="information-circle" size={20} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>System Information</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Users:</Text>
            <Text style={styles.infoValue}>{users.length}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Admins:</Text>
            <Text style={styles.infoValue}>
              {users.filter((u) => u.role === 'admin').length}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Tutors:</Text>
            <Text style={styles.infoValue}>
              {users.filter((u) => u.role === 'tutor').length}
            </Text>
          </View>
          <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Students:</Text>
        <Text style={styles.infoValue}>
              {users.filter((u) => u.role === 'student').length}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="flash" size={20} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>

        <TouchableOpacity style={styles.actionButton} onPress={loadUsers}>
          <Ionicons name="refresh" size={18} color={COLORS.primary} />
          <Text style={styles.actionButtonText}>Refresh Data</Text>
        </TouchableOpacity>
      </View>
        </>
      )}
    </ScrollView>
  );
}

function getRoleBadgeStyle(role: string) {
  switch (role) {
    case 'admin':
      return { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary };
    case 'tutor':
      return { backgroundColor: COLORS.success + '20', borderColor: COLORS.success };
    default:
      return { backgroundColor: COLORS.mediumGray + '20', borderColor: COLORS.mediumGray };
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: 4,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
  },
  tabActive: { backgroundColor: COLORS.primary + '15' },
  tabText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary },

  section: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.sm,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  userCount: { fontSize: 12, color: COLORS.textSecondary, marginBottom: SPACING.sm },

  userCard: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
  userInfo: { flex: 1 },
  userName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  userEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
  },
  roleBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },

  userActions: {
    padding: SPACING.md,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  actionsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  roleButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  roleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.offWhite,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  roleButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleButtonText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  roleButtonTextActive: { color: COLORS.white },

  restrictedBox: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  restrictedText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  infoCard: { gap: SPACING.sm },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  infoLabel: { fontSize: 13, color: COLORS.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary + '12',
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  actionButtonText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
});
