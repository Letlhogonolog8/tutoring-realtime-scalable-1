import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { trackScreen, trackEvent, AnalyticsEvents } from '../../lib/analytics';
import Header from '../../components/Header';
import SectionTitle from '../../components/SectionTitle';
import StatCard from '../../components/StatCard';
import TestimonialCard from '../../components/TestimonialCard';
import PricingCard from '../../components/PricingCard';
import ChatWidget from '../../components/ChatWidget';
import Footer from '../../components/Footer';

import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  IMAGES,
  SERVICES,
  PRICING_PACKAGES,
  TESTIMONIALS,
} from '../../lib/theme';

const { width } = Dimensions.get('window');

const FEATURED_SERVICES = SERVICES.slice(0, 6);

const WHY_US = [
  { icon: 'shield-checkmark', title: 'Trusted Experts', desc: 'Qualified professionals with years of academic and business experience' },
  { icon: 'time', title: 'Fast Turnaround', desc: 'Most services delivered within 1-7 business days' },
  { icon: 'cash', title: 'Affordable Pricing', desc: 'Competitive rates with special package deals available' },
  { icon: 'ribbon', title: 'Quality Guaranteed', desc: 'Free revisions until you are 100% satisfied with the work' },
  { icon: 'people', title: 'Personalized Support', desc: 'Dedicated support via WhatsApp, email, and phone' },
  { icon: 'lock-closed', title: 'Confidential', desc: 'Your documents and information are kept strictly confidential' },
];

export default function HomeScreen() {
  const router = useRouter();

  useEffect(() => {
    trackScreen('Home');
  }, []);

  const openWhatsApp = () => {
    const url = 'https://wa.me/27844770485?text=Hi%20Kindleah%2C%20I%20would%20like%20to%20enquire%20about%20your%20services.';
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) return Linking.openURL(url);
        Alert.alert('Error', 'Unable to open WhatsApp on your device.');
      })
      .catch(() => Alert.alert('Error', 'Something went wrong.'));
  };

  return (
    <View style={styles.container}>
      <Header title="Academic & Business Solutions" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Image source={{ uri: IMAGES.tutorSolo }} style={styles.heroImage} />
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <View style={styles.heroBadge}>
              <Ionicons name="star" size={12} color={COLORS.accentOrange} />
              <Text style={styles.heroBadgeText}>EST. 2021</Text>
            </View>
            <Text style={styles.heroTitle}>
              Empowering Your{'\n'}Academic &{'\n'}Business Success
            </Text>
            <Text style={styles.heroSubtitle}>
              Professional research, thesis writing, business registration, and consulting services tailored to your needs.
            </Text>
            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                style={styles.heroPrimaryBtn}
                onPress={() => router.push('/(tabs)/booking')}
                activeOpacity={0.8}
              >
                <Ionicons name="calendar" size={18} color={COLORS.white} />
                <Text style={styles.heroPrimaryBtnText}>Book Now</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroSecondaryBtn}
                onPress={() => router.push('/(tabs)/services')}
                activeOpacity={0.8}
              >
                <Text style={styles.heroSecondaryBtnText}>Our Services</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>
          {/* Stats Row */}
          <View style={styles.statsRow}>
            <StatCard icon="people" value="500+" label="Clients Served" />
            <StatCard icon="document-text" value="1,200+" label="Projects Done" />
            <StatCard icon="star" value="4.9" label="Rating" />
          </View>
        </View>

        {/* Logo Banner */}
        <View style={styles.logoBanner}>
          <Image source={{ uri: IMAGES.logo }} style={styles.logoBannerImg} resizeMode="contain" />
          <View>
            <Text style={styles.logoBannerTitle}>Kindleah Investment & Projects Pty Ltd</Text>
            <Text style={styles.logoBannerSub}>Research | Business | Consulting</Text>
          </View>
        </View>

        {/* Why Choose Us */}
        <View style={styles.section}>
          <SectionTitle
            title="Why Choose Us"
            subtitle="We deliver excellence in every project we undertake"
          />
          <View style={styles.whyGrid}>
            {WHY_US.map((item, index) => (
              <View key={index} style={styles.whyCard}>
                <View style={styles.whyIconContainer}>
                  <Ionicons name={item.icon as any} size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.whyTitle}>{item.title}</Text>
                <Text style={styles.whyDesc}>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Featured Services */}
        <View style={styles.sectionDark}>
          <SectionTitle
            title="Our Services"
            subtitle="Comprehensive academic and business solutions"
            light
          />
          <View style={styles.featuredGrid}>
            {FEATURED_SERVICES.map((service) => (
              <TouchableOpacity
                key={service.id}
                style={styles.featuredCard}
                onPress={() => router.push('/(tabs)/services')}
                activeOpacity={0.85}
              >
                <View style={styles.featuredIconWrap}>
                  <Ionicons name={service.icon as any} size={28} color={COLORS.primary} />
                </View>
                <Text style={styles.featuredTitle}>{service.title}</Text>
                <Text style={styles.featuredDesc} numberOfLines={2}>
                  {service.description}
                </Text>
                <Text style={styles.featuredPrice}>{service.price}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.viewAllBtn}
            onPress={() => router.push('/(tabs)/services')}
            activeOpacity={0.8}
          >
            <Text style={styles.viewAllText}>View All Services</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.accentOrange} />
          </TouchableOpacity>
        </View>

        {/* Special Offers */}
        <View style={styles.section}>
          <SectionTitle
            title="Special Offers"
            subtitle="Take advantage of our current promotions"
          />
          {PRICING_PACKAGES.map((pkg) => {
            const normal = parseInt(pkg.normalPrice.replace(/[^\d]/g, ''), 10);
            const discounted = parseInt(pkg.price.replace(/[^\d]/g, ''), 10);
            const saving = normal - discounted;
            return (
              <TouchableOpacity
                key={pkg.id}
                style={styles.offerCard}
                onPress={() => router.push('/(tabs)/booking')}
                activeOpacity={0.85}
              >
                {pkg.isPopular && (
                  <View style={styles.offerPopularBadge}>
                    <Ionicons name="star" size={11} color={COLORS.white} />
                    <Text style={styles.offerPopularText}>MOST POPULAR</Text>
                  </View>
                )}
                <View style={styles.offerCardTop}>
                  <View style={styles.offerCardLeft}>
                    <Text style={styles.offerCardTitle}>{pkg.title}</Text>
                    <Text style={styles.offerCardSub}>{pkg.subtitle}</Text>
                  </View>
                  <View style={styles.offerPriceCol}>
                    <Text style={styles.offerNormalPrice}>{pkg.normalPrice}</Text>
                    <Text style={styles.offerDiscountedPrice}>{pkg.price}</Text>
                    <View style={styles.offerSaveBadge}>
                      <Text style={styles.offerSaveText}>Save R{saving.toLocaleString()}</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.offerDivider} />
                <View style={styles.offerFeatures}>
                  {pkg.features.map((f, i) => (
                    <View key={i} style={styles.offerFeatureRow}>
                      <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                      <Text style={styles.offerFeatureText}>{f}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.offerBookRow}>
                  <Text style={styles.offerBookText}>Book this package</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pricing Packages */}
        <View style={styles.section}>
          <SectionTitle
            title="Pricing Packages"
            subtitle="Choose the package that suits your business needs"
          />
          {PRICING_PACKAGES.map((pkg) => (
            <PricingCard
              key={pkg.id}
              {...pkg}
              onPress={() => router.push('/(tabs)/booking')}
            />
          ))}
        </View>

        {/* Testimonials */}
        <View style={styles.sectionGray}>
          <View style={{ paddingHorizontal: SPACING.md }}>
            <SectionTitle
              title="What Our Clients Say"
              subtitle="Trusted by students and businesses across South Africa"
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: SPACING.md }}
          >
            {TESTIMONIALS.map((item) => (
              <TestimonialCard key={item.id} {...item} />
            ))}
          </ScrollView>
        </View>


        {/* Research Services */}
        <View style={styles.section}>
          <SectionTitle
            title="Research Services"
            subtitle="Quantitative, Qualitative & Mixed Methods expertise"
          />
          <View style={styles.researchGrid}>
            {SERVICES.filter((s) => s.category === 'Research' || s.category === 'Technical').map((s) => (
              <TouchableOpacity
                key={s.id}
                style={styles.researchCard}
                onPress={() => router.push('/(tabs)/booking')}
                activeOpacity={0.85}
              >
                <View style={styles.researchIconWrap}>
                  <Ionicons name={s.icon as any} size={22} color={COLORS.primary} />
                </View>
                <View style={styles.researchCardBody}>
                  <Text style={styles.researchCardTitle}>{s.title}</Text>
                  <Text style={styles.researchCardDesc} numberOfLines={2}>{s.description}</Text>
                  <View style={styles.researchCardFooter}>
                    <Text style={styles.researchCardPrice}>{s.price}</Text>
                    <View style={styles.researchCardMeta}>
                      <Ionicons name="time-outline" size={12} color={COLORS.textSecondary} />
                      <Text style={styles.researchCardTurnaround}>{s.turnaround}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.viewAllBtn}
            onPress={() => router.push('/(tabs)/services')}
            activeOpacity={0.8}
          >
            <Text style={styles.viewAllText}>View All Services</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.accentOrange} />
          </TouchableOpacity>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaSection}>
          <Image source={{ uri: IMAGES.tutorCouple }} style={styles.ctaImage} />
          <View style={styles.ctaOverlay} />
          <View style={styles.ctaContent}>
            <Text style={styles.ctaTitle}>Ready to Get Started?</Text>
            <Text style={styles.ctaSubtitle}>
              Let us help you achieve your academic and business goals. Contact us today for a free consultation.
            </Text>
            <View style={styles.ctaBtnRow}>
              <TouchableOpacity style={styles.ctaBtn} onPress={() => router.push('/(tabs)/booking')} activeOpacity={0.8}>
                <Ionicons name="calendar-outline" size={18} color={COLORS.white} />
                <Text style={styles.ctaBtnText}>Book a Session</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ctaWhatsApp} onPress={openWhatsApp} activeOpacity={0.8}>
                <Ionicons name="logo-whatsapp" size={18} color={COLORS.white} />
                <Text style={styles.ctaBtnText}>WhatsApp Us</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Footer />
      </ScrollView>
      <ChatWidget />
    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  // Hero
  heroSection: {
    position: 'relative',
    minHeight: 520,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,61,82,0.82)',
  },
  heroContent: {
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    gap: 6,
    marginBottom: SPACING.md,
  },
  heroBadgeText: {
    color: COLORS.accentOrange,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.white,
    lineHeight: 42,
    marginBottom: SPACING.md,
  },
  heroSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  heroBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SPACING.xl,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  heroPrimaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  heroSecondaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  // Logo Banner
  logoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    gap: 12,
    ...SHADOWS.small,
  },
  logoBannerImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.offWhite,
  },
  logoBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  logoBannerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  // Sections
  section: {
    padding: SPACING.lg,
  },
  sectionDark: {
    backgroundColor: COLORS.primaryDark,
    padding: SPACING.lg,
  },
  sectionGray: {
    backgroundColor: COLORS.offWhite,
    paddingVertical: SPACING.xl,
  },
  // Why Choose Us
  whyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  whyCard: {
    width: (width - SPACING.lg * 2 - 12) / 2,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  whyIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary + '12',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  whyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  whyDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  // Featured Services
  featuredGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featuredCard: {
    width: (width - SPACING.lg * 2 - 12) / 2,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  featuredIconWrap: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  featuredTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  featuredDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: 8,
  },
  featuredPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
    gap: 6,
  },
  viewAllText: {
    color: COLORS.accentOrange,
    fontSize: 15,
    fontWeight: '700',
  },
  // Offer Cards
  offerCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    overflow: 'hidden',
  },
  offerPopularBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accent,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
  },
  offerPopularText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  offerCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  offerCardLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  offerCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  offerCardSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  offerPriceCol: {
    alignItems: 'flex-end',
  },
  offerNormalPrice: {
    fontSize: 12,
    color: COLORS.mediumGray,
    textDecorationLine: 'line-through',
  },
  offerDiscountedPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
  },
  offerSaveBadge: {
    backgroundColor: COLORS.success + '18',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    marginTop: 4,
  },
  offerSaveText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  offerDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SPACING.sm,
  },
  offerFeatures: {
    gap: 6,
  },
  offerFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  offerFeatureText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  offerBookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: SPACING.sm,
  },
  offerBookText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  // Research Services
  researchGrid: {
    gap: 10,
  },
  researchCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: 12,
    ...SHADOWS.small,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  researchIconWrap: {
    width: 42,
    height: 42,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  researchCardBody: {
    flex: 1,
  },
  researchCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  researchCardDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginBottom: 8,
  },
  researchCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  researchCardPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  researchCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  researchCardTurnaround: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  // CTA
  ctaSection: {
    position: 'relative',
    minHeight: 320,
  },
  ctaImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  ctaOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,61,82,0.88)',
  },
  ctaContent: {
    padding: SPACING.xl,
    justifyContent: 'center',
    flex: 1,
  },
  ctaTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  ctaSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  ctaBtnRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  ctaWhatsApp: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#25D366',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
