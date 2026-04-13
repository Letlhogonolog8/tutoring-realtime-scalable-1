import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, IMAGES, CONTACT_INFO } from '../lib/theme';

const safeOpen = (url: string) => {
  Linking.canOpenURL(url)
    .then((supported) => {
      if (supported) return Linking.openURL(url);
      Alert.alert('Error', 'Unable to open this link on your device.');
    })
    .catch(() => Alert.alert('Error', 'Something went wrong opening the link.'));
};

export default function Footer() {
  const openPhone = (phone: string) => {
    safeOpen(`tel:${phone.replace(/\s/g, '')}`);
  };

  const openEmail = () => {
    safeOpen(`mailto:${CONTACT_INFO.email}`);
  };

  const openWhatsApp = () => {
    safeOpen(`https://wa.me/27844770485`);
  };

  const openSocial = (platform: string) => {
    const urls: Record<string, string> = {
      facebook: 'https://www.facebook.com/kindleahinvestment',
      instagram: 'https://www.instagram.com/kindleahinvestment',
      linkedin: 'https://www.linkedin.com/company/kindleahinvestment',
      twitter: 'https://www.twitter.com/kindleahinvest',
    };
    const url = urls[platform];
    if (url) safeOpen(url);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.brandRow}>
          <Image source={{ uri: IMAGES.logo }} style={styles.logo} resizeMode="contain" />
          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>Kindleah InvePro</Text>
            <Text style={styles.brandTag}>EST. 2021</Text>
          </View>
        </View>
        <Text style={styles.brandDesc}>
          Your trusted partner for academic research, business services, and professional development. Empowering success since 2021.
        </Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.linksSection}>
        <View style={styles.linkColumn}>
          <Text style={styles.linkTitle}>Services</Text>
          <Text style={styles.linkItem}>Thesis Writing</Text>
          <Text style={styles.linkItem}>Research Methodology</Text>
          <Text style={styles.linkItem}>Data Analysis</Text>
          <Text style={styles.linkItem}>Business Registration</Text>
          <Text style={styles.linkItem}>Bookkeeping</Text>
        </View>
        <View style={styles.linkColumn}>
          <Text style={styles.linkTitle}>Quick Links</Text>
          <Text style={styles.linkItem}>About Us</Text>
          <Text style={styles.linkItem}>Our Services</Text>
          <Text style={styles.linkItem}>Book a Session</Text>
          <Text style={styles.linkItem}>Contact Us</Text>
          <Text style={styles.linkItem}>FAQ</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.contactSection}>
        <Text style={styles.linkTitle}>Get in Touch</Text>
        <TouchableOpacity style={styles.contactRow} onPress={() => openPhone(CONTACT_INFO.phone1)}>
          <Ionicons name="call-outline" size={16} color={COLORS.accentOrange} />
          <Text style={styles.contactText}>{CONTACT_INFO.phone1}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.contactRow} onPress={() => openPhone(CONTACT_INFO.phone2)}>
          <Ionicons name="call-outline" size={16} color={COLORS.accentOrange} />
          <Text style={styles.contactText}>{CONTACT_INFO.phone2}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.contactRow} onPress={openEmail}>
          <Ionicons name="mail-outline" size={16} color={COLORS.accentOrange} />
          <Text style={styles.contactText}>{CONTACT_INFO.email}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.contactRow} onPress={openWhatsApp}>
          <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
          <Text style={styles.contactText}>WhatsApp Us</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      <View style={styles.socialRow}>
        <TouchableOpacity style={styles.socialBtn} onPress={() => openSocial('facebook')} activeOpacity={0.8}>
          <Ionicons name="logo-facebook" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.socialBtn} onPress={() => openSocial('instagram')} activeOpacity={0.8}>
          <Ionicons name="logo-instagram" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.socialBtn} onPress={() => openSocial('linkedin')} activeOpacity={0.8}>
          <Ionicons name="logo-linkedin" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.socialBtn} onPress={() => openSocial('twitter')} activeOpacity={0.8}>
          <Ionicons name="logo-twitter" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <Text style={styles.copyright}>
        © 2021 - 2026 Kindleah Investment and Projects Pty Ltd. All rights reserved.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.primaryDark,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  topSection: {
    marginBottom: SPACING.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
  },
  brandInfo: {
    marginLeft: SPACING.sm,
  },
  brandName: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  brandTag: {
    color: COLORS.mediumGray,
    fontSize: 11,
    fontWeight: '600',
  },
  brandDesc: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: SPACING.lg,
  },
  linksSection: {
    flexDirection: 'row',
    gap: SPACING.xl,
  },
  linkColumn: {
    flex: 1,
  },
  linkTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  linkItem: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    marginBottom: 8,
  },
  contactSection: {},
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  contactText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  socialBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  copyright: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
