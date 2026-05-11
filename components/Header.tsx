import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, IMAGES, SPACING, SHADOWS, BORDER_RADIUS } from '../lib/theme';
import { useAuth } from '../lib/auth';
import AuthModal from './AuthModal';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export default function Header({ title, showBack, onBack }: HeaderProps) {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <>
      <View style={styles.container}>
        <View style={styles.inner}>
          {showBack ? (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
          ) : null}
          <Image source={{ uri: IMAGES.logo }} style={styles.logo} resizeMode="contain" />
          <View style={styles.titleContainer}>
            <Text style={styles.brandName}>Kindleah InvePro</Text>
            {title ? <Text style={styles.subtitle}>{title}</Text> : null}
          </View>

          {/* Auth Section */}
          {user ? (
            <View style={styles.userSection}>
              <TouchableOpacity
                style={styles.userBtn}
                onPress={() => setShowMenu(!showMenu)}
                activeOpacity={0.7}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
                <Ionicons
                  name={showMenu ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color="rgba(255,255,255,0.6)"
                />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.signInBtn}
              onPress={() => setAuthModalVisible(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="person-outline" size={16} color={COLORS.white} />
              <Text style={styles.signInText}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* User dropdown menu */}
        {showMenu && user && (
          <View style={styles.dropdown}>
            <View style={styles.dropdownHeader}>
              <View style={styles.dropdownAvatar}>
                <Text style={styles.dropdownAvatarText}>{initials}</Text>
              </View>
              <View style={styles.dropdownInfo}>
                <Text style={styles.dropdownName} numberOfLines={1}>{displayName}</Text>
                <Text style={styles.dropdownEmail} numberOfLines={1}>{user.email}</Text>
              </View>
            </View>
            <View style={styles.dropdownDivider} />
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowMenu(false);
                signOut();
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.error} />
              <Text style={styles.dropdownLogout}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
        onUserSuccess={() => { setAuthModalVisible(false); router.replace('/'); }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.primaryDark,
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: SPACING.md,
    ...SHADOWS.medium,
    zIndex: 100,
    overflow: 'visible',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    marginRight: SPACING.sm,
    padding: 4,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
  },
  titleContainer: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  brandName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: COLORS.mediumGray,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  // Auth
  userSection: {
    position: 'relative',
  },
  userBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  signInText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  // Dropdown
  dropdown: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    ...SHADOWS.large,
    zIndex: 200,
    position: 'relative',
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    gap: 10,
  },
  dropdownAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownAvatarText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  dropdownInfo: {
    flex: 1,
  },
  dropdownName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dropdownEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SPACING.xs,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    gap: 10,
    borderRadius: BORDER_RADIUS.sm,
  },
  dropdownLogout: {
    fontSize: 14,
    color: COLORS.error,
    fontWeight: '600',
  },
});
