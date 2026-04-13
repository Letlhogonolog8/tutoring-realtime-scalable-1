import React, { useState } from 'react';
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

        {/* Special Offers Image */}
        <View style={styles.section}>
          <SectionTitle
            title="Special Offers"
            subtitle="Take advantage of our current promotions"
          />
          <View style={styles.offerImageContainer}>
            <Image source={{ uri: IMAGES.specialOffer }} style={styles.offerImage} resizeMode="cover" />
            <View style={styles.offerOverlay}>
              <View style={styles.offerBadge}>
                <Text style={styles.offerBadgeText}>LIMITED TIME</Text>
              </View>
            </View>
          </View>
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


        {/* Research Flyer */}
        <View style={styles.section}>
          <SectionTitle
            title="Research Services"
            subtitle="Quantitative, Qualitative & Mixed Methods expertise"
          />
          <View style={styles.flyerContainer}>
            <Image source={{ uri: IMAGES.researchFlyer }} style={styles.flyerImage} resizeMode="cover" />
          </View>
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
  // Offer Image
  offerImageContainer: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  offerImage: {
    width: '100%',
    height: 300,
  },
  offerOverlay: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
  },
  offerBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  offerBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  // Flyer
  flyerContainer: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  flyerImage: {
    width: '100%',
    height: 350,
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
