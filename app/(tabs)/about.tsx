import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Header from '../../components/Header';
import FAQItem from '../../components/FAQItem';
import Footer from '../../components/Footer';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  IMAGES,
} from '../../lib/theme';

const { width } = Dimensions.get('window');

const FAQS = [
  {
    question: 'What types of research do you assist with?',
    answer: 'We assist with all types of academic research including Quantitative, Qualitative, and Mixed Methods approaches. Our services cover thesis proposals, literature reviews, methodology chapters, data collection and analysis, and full thesis writing.',
  },
  {
    question: 'How long does it take to complete a thesis?',
    answer: 'Turnaround times vary depending on the scope. A thesis proposal typically takes 3-5 days, literature reviews 5-7 days, and a full thesis 14-30 days. We also offer expedited services for urgent requests.',
  },
  {
    question: 'What business registration services do you offer?',
    answer: 'We handle CK (Company Registration), BBBEE certificates, CSD registration, SARS registration, business profiles, business plans, bank account setup, and compliance documents.',
  },
  {
    question: 'Do you offer revisions?',
    answer: 'Yes! All our services include free revisions until you are satisfied with the work. We believe in delivering quality that meets your expectations.',
  },
  {
    question: 'How do I make a payment?',
    answer: 'We accept EFT/bank transfers, cash deposits, and mobile payments. A 50% deposit is required to start work, with the balance due upon completion.',
  },
  {
    question: 'Is my work kept confidential?',
    answer: 'Absolutely. We maintain strict confidentiality for all client work. Your documents, personal information, and project details are never shared with third parties.',
  },
  {
    question: 'Can I track the progress of my project?',
    answer: 'Yes, we provide regular updates via WhatsApp or email. You can also request milestone check-ins for larger projects like full thesis writing.',
  },
  {
    question: 'Do you offer discounts for multiple services?',
    answer: 'Yes! We have special package deals that offer significant savings. Check our pricing packages or contact us for a custom quote based on your needs.',
  },
];

const MILESTONES = [
  { year: '2020', title: 'Founded', desc: 'Kindleah Investment and Projects Pty Ltd established' },
  { year: '2021', title: 'Kindleah InvePro', desc: 'Launched academic research and business services' },
  { year: '2022', title: '200+ Clients', desc: 'Served over 200 students and businesses' },
  { year: '2023', title: 'Expanded Services', desc: 'Added bookkeeping, accounting, and compliance services' },
  { year: '2024', title: '500+ Projects', desc: 'Completed over 500 successful projects' },
  { year: '2025', title: 'Digital Platform', desc: 'Launched online booking and consultation platform' },
];

const EXPERTISE = [
  { icon: 'school', label: 'Masters & PhD Research', count: '300+' },
  { icon: 'document-text', label: 'Thesis & Dissertations', count: '250+' },
  { icon: 'business', label: 'Business Registrations', count: '400+' },
  { icon: 'bar-chart', label: 'Data Analysis Projects', count: '150+' },
  { icon: 'create', label: 'Editing & Proofreading', count: '200+' },
  { icon: 'briefcase', label: 'Business Plans', count: '100+' },
];

export default function AboutScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Header title="About Us" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Profile */}
        <View style={styles.profileHero}>
          <Image source={{ uri: IMAGES.tutorCouple }} style={styles.profileImage} />
          <View style={styles.profileOverlay} />
          <View style={styles.profileContent}>
            <Image source={{ uri: IMAGES.logo }} style={styles.profileLogo} resizeMode="contain" />
            <Text style={styles.profileTitle}>Kindleah InvePro</Text>
            <Text style={styles.profileSubtitle}>Investment & Projects Pty Ltd</Text>
            <Text style={styles.profileEst}>Established 2021</Text>
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <View style={styles.accentBar} />
          <Text style={styles.sectionTitle}>Our Story</Text>
          <Text style={styles.bodyText}>
            Kindleah Investment and Projects Pty Ltd was founded with a vision to bridge the gap between academic excellence and business success. We understand the challenges that students and entrepreneurs face, and we are committed to providing professional, reliable, and affordable solutions.
          </Text>
          <Text style={styles.bodyText}>
            Our team of qualified professionals brings years of experience in academic research, business consulting, and financial services. We have helped hundreds of students achieve their academic goals and assisted numerous businesses in establishing their presence in the South African market.
          </Text>
        </View>

        {/* Meet the Team */}
        <View style={styles.teamSection}>
          <View style={styles.accentBarLight} />
          <Text style={styles.sectionTitleLight}>Meet the Team</Text>
          <View style={styles.teamGrid}>
            <View style={styles.teamCard}>
              <Image source={{ uri: IMAGES.tutorSolo }} style={styles.teamImage} />
              <View style={styles.teamInfo}>
                <Text style={styles.teamName}>Lead Consultant</Text>
                <Text style={styles.teamRole}>Research & Business Strategy</Text>
                <Text style={styles.teamBio}>
                  Experienced academic researcher and business consultant with expertise in quantitative and qualitative research methodologies, business development, and financial compliance.
                </Text>
                <View style={styles.teamSkills}>
                  {['Research', 'Strategy', 'Consulting', 'Analysis'].map((skill) => (
                    <View key={skill} style={styles.skillBadge}>
                      <Text style={styles.skillText}>{skill}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Expertise Stats */}
        <View style={styles.section}>
          <View style={styles.accentBar} />
          <Text style={styles.sectionTitle}>Our Expertise</Text>
          <Text style={styles.sectionDesc}>Projects completed across various domains</Text>
          <View style={styles.expertiseGrid}>
            {EXPERTISE.map((item, index) => (
              <View key={index} style={styles.expertiseCard}>
                <View style={styles.expertiseIconWrap}>
                  <Ionicons name={item.icon as any} size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.expertiseCount}>{item.count}</Text>
                <Text style={styles.expertiseLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.timelineSection}>
          <View style={styles.accentBarLight} />
          <Text style={styles.sectionTitleLight}>Our Journey</Text>
          {MILESTONES.map((milestone, index) => (
            <View key={index} style={styles.timelineItem}>
              <View style={styles.timelineDot}>
                <View style={styles.timelineDotInner} />
              </View>
              {index < MILESTONES.length - 1 && <View style={styles.timelineLine} />}
              <View style={styles.timelineContent}>
                <Text style={styles.timelineYear}>{milestone.year}</Text>
                <Text style={styles.timelineTitle}>{milestone.title}</Text>
                <Text style={styles.timelineDesc}>{milestone.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Mission & Vision */}
        <View style={styles.section}>
          <View style={styles.mvGrid}>
            <View style={styles.mvCard}>
              <View style={styles.mvIconWrap}>
                <Ionicons name="flag" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.mvTitle}>Our Mission</Text>
              <Text style={styles.mvText}>
                To empower students and businesses with professional, accessible, and affordable academic research and business consulting services that drive success.
              </Text>
            </View>
            <View style={styles.mvCard}>
              <View style={styles.mvIconWrap}>
                <Ionicons name="eye" size={28} color={COLORS.accent} />
              </View>
              <Text style={styles.mvTitle}>Our Vision</Text>
              <Text style={styles.mvText}>
                To be the leading academic and business support provider in South Africa, recognized for excellence, integrity, and transformative impact.
              </Text>
            </View>
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.section}>
          <View style={styles.accentBar} />
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <Text style={styles.sectionDesc}>Find answers to common questions</Text>
          {FAQS.map((faq, index) => (
            <FAQItem key={index} question={faq.question} answer={faq.answer} />
          ))}
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <Ionicons name="rocket" size={40} color={COLORS.primary} />
          <Text style={styles.ctaTitle}>Ready to Work With Us?</Text>
          <Text style={styles.ctaDesc}>
            Join hundreds of satisfied clients who trust Kindleah InvePro for their academic and business needs.
          </Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => router.push('/(tabs)/booking')}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar" size={18} color={COLORS.white} />
            <Text style={styles.ctaBtnText}>Book a Consultation</Text>
          </TouchableOpacity>
        </View>

        <Footer />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  // Profile Hero
  profileHero: {
    position: 'relative',
    height: 300,
  },
  profileImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  profileOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,61,82,0.85)',
  },
  profileContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  profileLogo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    marginBottom: SPACING.md,
  },
  profileTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.white,
  },
  profileSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  profileEst: {
    fontSize: 12,
    color: COLORS.accentOrange,
    fontWeight: '700',
    marginTop: 8,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  // Sections
  section: {
    padding: SPACING.lg,
  },
  accentBar: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginBottom: SPACING.sm,
  },
  accentBarLight: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.accentOrange,
    borderRadius: 2,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  sectionTitleLight: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  sectionDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  bodyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 24,
    marginBottom: SPACING.md,
  },
  // Team
  teamSection: {
    backgroundColor: COLORS.primaryDark,
    padding: SPACING.lg,
  },
  teamGrid: {},
  teamCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  teamImage: {
    width: '100%',
    height: 300,
  },
  teamInfo: {
    padding: SPACING.lg,
  },
  teamName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
  },
  teamRole: {
    fontSize: 14,
    color: COLORS.accentOrange,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: SPACING.sm,
  },
  teamBio: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  teamSkills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillBadge: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  skillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  // Expertise
  expertiseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  expertiseCard: {
    width: (width - SPACING.lg * 2 - 12) / 2,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  expertiseIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '12',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  expertiseCount: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
  },
  expertiseLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  // Timeline
  timelineSection: {
    backgroundColor: COLORS.primaryDark,
    padding: SPACING.lg,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
    position: 'relative',
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.accentOrange,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    zIndex: 1,
  },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.white,
  },
  timelineLine: {
    position: 'absolute',
    left: 7,
    top: 20,
    bottom: -SPACING.lg,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  timelineContent: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  timelineYear: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentOrange,
    letterSpacing: 1,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 2,
  },
  timelineDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  // Mission & Vision
  mvGrid: {
    gap: SPACING.md,
  },
  mvCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  mvIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  mvTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  mvText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  // CTA
  ctaSection: {
    padding: SPACING.xl,
    alignItems: 'center',
    backgroundColor: COLORS.primary + '08',
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  ctaDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
    marginBottom: SPACING.lg,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
