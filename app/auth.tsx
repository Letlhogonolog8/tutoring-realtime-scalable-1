import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AuthModal from '../components/AuthModal';
import { COLORS, SPACING, BORDER_RADIUS, IMAGES } from '../lib/theme';

const FEATURES = [
  {
    icon: 'library-outline' as const,
    label: 'Research & Academic',
    desc: 'Theses, proposals, literature reviews & data analysis',
    color: '#2980b9',
  },
  {
    icon: 'create-outline' as const,
    label: 'Language & Editing',
    desc: 'Proofreading, academic editing & language polishing',
    color: '#10b981',
  },
  {
    icon: 'briefcase-outline' as const,
    label: 'Business Services',
    desc: 'Company registration, BBBEE, CSD, SARS & business plans',
    color: '#f59e0b',
  },
];

export default function AuthScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={{ uri: IMAGES.logo }} style={styles.logo} />
          <Text style={styles.title}>Kindleah InvePro</Text>
          <Text style={styles.subtitle}>
            South Africa's trusted partner for academic research{'\n'}and business services
          </Text>

          {/* Feature highlights */}
          <View style={styles.featuresWrap}>
            {FEATURES.map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <View style={[styles.featureIcon, { backgroundColor: f.color + '28' }]}>
                  <Ionicons name={f.icon} size={18} color={f.color} />
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureLabel}>{f.label}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.trustBadge}>
            <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
            <Text style={styles.trustText}>Trusted by academics & entrepreneurs across South Africa</Text>
          </View>
        </View>

        <AuthModal
          visible
          onClose={() => {}}
          onAdminSuccess={() => router.replace('/admin/dashboard')}
          onUserSuccess={() => router.replace('/(tabs)/profile')}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryDark,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.lg,
    alignItems: 'center',
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.white,
    marginBottom: SPACING.xs,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.70)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  featuresWrap: {
    width: '100%',
    gap: 10,
    marginBottom: SPACING.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    gap: 12,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: { flex: 1 },
  featureLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.60)',
    lineHeight: 17,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.sm,
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: BORDER_RADIUS.full,
  },
  trustText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.80)',
    fontWeight: '600',
  },
});
