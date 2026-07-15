import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  IMAGES,
  CONTACT_INFO,
} from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { saveDraftContact, getDraftContact, clearDraftContact } from '../../lib/offlineStorage';
import { checkRateLimit, setRateLimit, getRemainingCooldown } from '../../lib/rateLimit';
import { notifyAdmins } from '../../lib/push';
import { trackScreen, trackEvent, AnalyticsEvents } from '../../lib/analytics';
import { checkConnectivity } from '../../lib/network';

const SUBJECTS = [
  'General Inquiry',
  'Research Services',
  'Business Registration',
  'Thesis Assistance',
  'Pricing & Packages',
  'Technical Services',
  'Bookkeeping & Accounting',
  'Other',
];

export default function ContactScreen() {
  const { user, profile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);

  // Pre-fill user data when logged in
  useEffect(() => {
    if (user && profile) {
      if (profile.full_name && !fullName) setFullName(profile.full_name);
      if (user.email && !email) setEmail(user.email);
      if (profile.phone && !phone) setPhone(profile.phone);
    }
  }, [user, profile, fullName, email, phone]);

  useEffect(() => {
    trackScreen('Contact');
    trackEvent(AnalyticsEvents.CONTACT_FORM_OPENED);
  }, []);

  // Load draft on mount
  useEffect(() => {
    getDraftContact().then((draft) => {
      if (draft) {
        setFullName(draft.fullName || '');
        setEmail(draft.email || '');
        setPhone(draft.phone || '');
        setSubject(draft.subject || '');
        setMessage(draft.message || '');
      }
    });
  }, []);

  // Auto-save draft on changes
  useEffect(() => {
    if (fullName || email || message) {
      saveDraftContact({ fullName, email, phone, subject, message });
    }
  }, [fullName, email, phone, subject, message]);

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^[0-9\s\+\-\(\)]{7,15}$/;

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full name');
      return;
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      Alert.alert('Required', 'Please enter a valid email address');
      return;
    }
    if (phone.trim() && !PHONE_REGEX.test(phone.trim())) {
      Alert.alert('Invalid', 'Please enter a valid phone number');
      return;
    }
    if (!subject) {
      Alert.alert('Required', 'Please select a subject');
      return;
    }
    if (!message.trim()) {
      Alert.alert('Required', 'Please enter your message');
      return;
    }

    const online = await checkConnectivity();
    if (!online) {
      Alert.alert('No Connection', 'Please check your internet connection and try again.');
      return;
    }

    const canSubmit = await checkRateLimit('contact', 60);
    if (!canSubmit) {
      const remaining = await getRemainingCooldown('contact', 60);
      Alert.alert('Please Wait', `You can submit another message in ${remaining} seconds.`);
      return;
    }

    setSubmitting(true);
    try {
      const msgData: any = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject,
        message: message.trim(),
      };
      if (user) {
        msgData.user_id = user.id;
      }
      const { error } = await supabase.from('contact_messages').insert(msgData);
      if (error) throw error;
      
      await setRateLimit('contact');
      await clearDraftContact();
      trackEvent(AnalyticsEvents.CONTACT_MESSAGE_SENT, { subject });
      notifyAdmins(
        'New Inquiry Received',
        `${fullName.trim()}: ${subject}`,
        { type: 'new_contact' }
      );
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert(
        'Submission Failed',
        err?.message || 'Unable to send your message. Please try again or contact us directly.',
        [{ text: 'OK' }]
      );
    }
    setSubmitting(false);
  };


  const safeOpen = (url: string) => {
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) return Linking.openURL(url);
        Alert.alert('Error', 'Unable to open this link on your device.');
      })
      .catch(() => Alert.alert('Error', 'Something went wrong opening the link.'));
  };

  const openPhone = (phoneNum: string) => {
    safeOpen(`tel:${phoneNum.replace(/\s/g, '')}`);
  };

  const openEmail = () => {
    safeOpen(`mailto:${CONTACT_INFO.email}`);
  };

  const openWhatsApp = () => {
    safeOpen('https://wa.me/27844770485?text=Hi%20Kindleah%2C%20I%20would%20like%20to%20enquire%20about%20your%20services.');
  };

  const openSocial = (platform: string) => {
    const urls: Record<string, string> = {
      Facebook: 'https://www.facebook.com/kindleahinvestment',
      Instagram: 'https://www.instagram.com/kindleahinvestment',
      LinkedIn: 'https://www.linkedin.com/company/kindleahinvestment',
    };
    const url = urls[platform];
    if (url) safeOpen(url);
  };

  if (submitted) {
    return (
      <View style={styles.container}>
        <Header title="Message Sent" />
        <View style={styles.successContainer}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>Message Sent!</Text>
          <Text style={styles.successDesc}>
            Thank you, {fullName}! We have received your message and will respond within 24 hours.
          </Text>
          <View style={styles.successActions}>
            <TouchableOpacity
              style={styles.successBtn}
              onPress={() => {
                setSubmitted(false);
                setFullName('');
                setEmail('');
                setPhone('');
                setSubject('');
                setMessage('');
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={18} color={COLORS.white} />
              <Text style={styles.successBtnText}>Send Another Message</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.whatsappBtn} onPress={openWhatsApp} activeOpacity={0.8}>
              <Ionicons name="logo-whatsapp" size={18} color={COLORS.white} />
              <Text style={styles.successBtnText}>Chat on WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Contact Us" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.heroSection}>
          <View style={styles.heroContent}>
            <Image source={{ uri: IMAGES.logo }} style={styles.heroLogo} contentFit="contain" />
            <Text style={styles.heroTitle}>Get in Touch</Text>
            <Text style={styles.heroSubtitle}>
              We'd love to hear from you. Reach out via any of the channels below or fill in the contact form.
            </Text>
          </View>
        </View>

        {/* Quick Contact Cards */}
        <View style={styles.quickContactSection}>
          <TouchableOpacity style={styles.contactCard} onPress={() => openPhone(CONTACT_INFO.phone1)} activeOpacity={0.8}>
            <View style={[styles.contactIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
              <Ionicons name="call" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.contactCardTitle}>Call Us</Text>
            <Text style={styles.contactCardValue}>{CONTACT_INFO.phone1}</Text>
            <Text style={styles.contactCardValue}>{CONTACT_INFO.phone2}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.contactCard} onPress={openEmail} activeOpacity={0.8}>
            <View style={[styles.contactIconWrap, { backgroundColor: COLORS.accent + '15' }]}>
              <Ionicons name="mail" size={24} color={COLORS.accent} />
            </View>
            <Text style={styles.contactCardTitle}>Email Us</Text>
            <Text style={styles.contactCardValue} numberOfLines={1}>{CONTACT_INFO.email}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.contactCard} onPress={openWhatsApp} activeOpacity={0.8}>
            <View style={[styles.contactIconWrap, { backgroundColor: '#25D366' + '15' }]}>
              <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
            </View>
            <Text style={styles.contactCardTitle}>WhatsApp</Text>
            <Text style={styles.contactCardValue}>Chat with us now</Text>
          </TouchableOpacity>
        </View>

        {/* Contact Form */}
        <View style={styles.formSection}>
          <View style={styles.accentBar} />
          <Text style={styles.formTitle}>Send Us a Message</Text>
          <Text style={styles.formDesc}>Fill in the form below and we'll get back to you promptly</Text>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor={COLORS.mediumGray}
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.label}>Email Address *</Text>
          <TextInput
            style={styles.input}
            placeholder="your@email.com"
            placeholderTextColor={COLORS.mediumGray}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="084 000 0000"
            placeholderTextColor={COLORS.mediumGray}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Subject *</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowSubjects(!showSubjects)}
            activeOpacity={0.8}
          >
            <Text style={[styles.selectText, !subject && { color: COLORS.mediumGray }]}>
              {subject || 'Select a subject'}
            </Text>
            <Ionicons
              name={showSubjects ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={COLORS.mediumGray}
            />
          </TouchableOpacity>
          {showSubjects && (
            <View style={styles.dropdown}>
              {SUBJECTS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.dropdownItem, subject === s && styles.dropdownItemActive]}
                  onPress={() => {
                    setSubject(s);
                    setShowSubjects(false);
                  }}
                >
                  <Text style={[styles.dropdownText, subject === s && styles.dropdownTextActive]}>
                    {s}
                  </Text>
                  {subject === s && <Ionicons name="checkmark" size={16} color={COLORS.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.labelRow}>
            <Text style={styles.label}>Message *</Text>
            <Text style={[styles.charCount, message.length > 900 && styles.charCountWarn]}>
              {message.length}/1000
            </Text>
          </View>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="How can we help you?"
            placeholderTextColor={COLORS.mediumGray}
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            maxLength={1000}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Ionicons name="send" size={18} color={COLORS.white} />
                <Text style={styles.submitBtnText}>Send Message</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Office Hours */}
        <View style={styles.hoursSection}>
          <View style={styles.hoursCard}>
            <Ionicons name="time" size={28} color={COLORS.primary} />
            <Text style={styles.hoursTitle}>Business Hours</Text>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Monday - Friday</Text>
              <Text style={styles.hoursTime}>08:00 - 17:00</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Saturday</Text>
              <Text style={styles.hoursTime}>09:00 - 13:00</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Sunday</Text>
              <Text style={styles.hoursTime}>Closed</Text>
            </View>
            <View style={styles.hoursDivider} />
            <View style={styles.hoursNote}>
              <Ionicons name="information-circle" size={16} color={COLORS.primary} />
              <Text style={styles.hoursNoteText}>
                WhatsApp messages are responded to 24/7
              </Text>
            </View>
          </View>
        </View>

        {/* Social Media */}
        <View style={styles.socialSection}>
          <Text style={styles.socialTitle}>Follow Us</Text>
          <Text style={styles.socialDesc}>Stay connected for updates and promotions</Text>
          <View style={styles.socialRow}>
            <TouchableOpacity style={[styles.socialBtn, { backgroundColor: '#1877F2' }]} onPress={() => openSocial('Facebook')} activeOpacity={0.8}>
              <Ionicons name="logo-facebook" size={24} color={COLORS.white} />
              <Text style={styles.socialBtnText}>Facebook</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.socialBtn, { backgroundColor: '#E4405F' }]} onPress={() => openSocial('Instagram')} activeOpacity={0.8}>
              <Ionicons name="logo-instagram" size={24} color={COLORS.white} />
              <Text style={styles.socialBtnText}>Instagram</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.socialBtn, { backgroundColor: '#0A66C2' }]} onPress={() => openSocial('LinkedIn')} activeOpacity={0.8}>
              <Ionicons name="logo-linkedin" size={24} color={COLORS.white} />
              <Text style={styles.socialBtnText}>LinkedIn</Text>
            </TouchableOpacity>
          </View>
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
  // Hero
  heroSection: {
    backgroundColor: COLORS.primaryDark,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  heroContent: {
    alignItems: 'center',
  },
  heroLogo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.white,
    marginBottom: SPACING.md,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.white,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 22,
  },
  // Quick Contact
  quickContactSection: {
    padding: SPACING.md,
    gap: 12,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  contactIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  contactCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  contactCardValue: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  // Form
  formSection: {
    padding: SPACING.lg,
  },
  accentBar: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginBottom: SPACING.sm,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  formDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    marginTop: SPACING.md,
  },
  charCount: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  charCountWarn: {
    color: COLORS.warning,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  textArea: {
    minHeight: 120,
  },
  selectInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectText: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  dropdown: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    marginTop: 4,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.small,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  dropdownItemActive: {
    backgroundColor: COLORS.primary + '08',
  },
  dropdownText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  dropdownTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.xl,
    gap: 8,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  // Hours
  hoursSection: {
    padding: SPACING.md,
  },
  hoursCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  hoursTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  hoursDay: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  hoursTime: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  hoursDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SPACING.md,
  },
  hoursNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hoursNoteText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
    flex: 1,
  },
  // Social
  socialSection: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  socialTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  socialDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  socialBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  // Success
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  successIconWrap: {
    marginBottom: SPACING.lg,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  successDesc: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  successActions: {
    gap: 12,
    width: '100%',
  },
  successBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25D366',
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
  },
  successBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
});

