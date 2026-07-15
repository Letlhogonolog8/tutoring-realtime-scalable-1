import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, SERVICES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { saveDraftBooking, getDraftBooking, clearDraftBooking } from '../../lib/offlineStorage';
import { checkRateLimit, setRateLimit, getRemainingCooldown } from '../../lib/rateLimit';
import { scheduleBookingNotification } from '../../lib/notifications';
import { notifyAdmins } from '../../lib/push';
import { trackScreen, trackEvent, AnalyticsEvents } from '../../lib/analytics';
import { checkConnectivity } from '../../lib/network';

const SERVICE_CATEGORIES = ['Research', 'Technical', 'Business'];

const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00',
];

const generateDates = () => {
  const dates: { label: string; value: string; day: string; date: string }[] = [];
  const today = new Date();
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    dates.push({
      label: `${dayNames[d.getDay()]}, ${d.getDate()} ${monthNames[d.getMonth()]}`,
      value: d.toISOString().split('T')[0],
      day: dayNames[d.getDay()],
      date: `${d.getDate()}`,
    });
  }
  return dates;
};

export default function BookingScreen() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [step, setStep] = useState(1);
  const [bookingId, setBookingId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Pre-fill user data when logged in
  useEffect(() => {
    if (user && profile) {
      if (profile.full_name && !fullName) setFullName(profile.full_name);
      if (user.email && !email) setEmail(user.email);
      if (profile.phone && !phone) setPhone(profile.phone);
    }
  }, [user, profile, fullName, email, phone]);

  useEffect(() => {
    trackScreen('Booking');
    trackEvent(AnalyticsEvents.BOOKING_STARTED);
  }, []);

  // Load draft on mount
  useEffect(() => {
    getDraftBooking().then((draft) => {
      if (draft) {
        setFullName(draft.fullName || '');
        setEmail(draft.email || '');
        setPhone(draft.phone || '');
        setSelectedCategory(draft.selectedCategory || '');
        setSelectedService(draft.selectedService || '');
        setSelectedDate(draft.selectedDate || '');
        setSelectedTime(draft.selectedTime || '');
        setNotes(draft.notes || '');
        setStep(draft.step || 1);
      }
    });
  }, []);

  // Auto-save draft on changes
  useEffect(() => {
    if (fullName || email || selectedCategory) {
      saveDraftBooking({
        fullName,
        email,
        phone,
        selectedCategory,
        selectedService,
        selectedDate,
        selectedTime,
        notes,
        step,
      });
    }
  }, [fullName, email, phone, selectedCategory, selectedService, selectedDate, selectedTime, notes, step]);

  const dates = useMemo(() => generateDates(), []);

  const categoryServices = useMemo(
    () => SERVICES.filter((s) => s.category === selectedCategory),
    [selectedCategory]
  );

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^[0-9\s\+\-\(\)]{7,15}$/;

  const validateStep1 = () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full name');
      return false;
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      Alert.alert('Required', 'Please enter a valid email address');
      return false;
    }
    if (phone.trim() && !PHONE_REGEX.test(phone.trim())) {
      Alert.alert('Invalid', 'Please enter a valid phone number');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!selectedCategory) {
      Alert.alert('Required', 'Please select a service category');
      return false;
    }
    if (!selectedService) {
      Alert.alert('Required', 'Please select a specific service');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!selectedDate) {
      Alert.alert('Required', 'Please select a preferred date');
      return false;
    }
    if (!selectedTime) {
      Alert.alert('Required', 'Please select a preferred time');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    const online = await checkConnectivity();
    if (!online) {
      Alert.alert('No Connection', 'Please check your internet connection and try again.');
      return;
    }

    const canSubmit = await checkRateLimit('booking', 60);
    if (!canSubmit) {
      const remaining = await getRemainingCooldown('booking', 60);
      Alert.alert('Please Wait', `You can submit another booking in ${remaining} seconds.`);
      return;
    }

    setSubmitting(true);
    try {
      const bookingData: any = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        service_category: selectedCategory,
        service_type: selectedService,
        preferred_date: selectedDate,
        preferred_time: selectedTime,
        additional_notes: notes.trim(),
      };
      if (user) {
        bookingData.user_id = user.id;
      }
      const { data, error } = await supabase.from('bookings').insert(bookingData).select().single();
      if (error) throw error;
      
      await setRateLimit('booking');
      await clearDraftBooking();
      await scheduleBookingNotification({
        serviceName: selectedService,
        date: selectedDate,
        time: selectedTime,
      });
      await notifyAdmins(
        'New Booking Received',
        `${fullName.trim()} booked ${selectedService} for ${selectedDate} at ${selectedTime}`,
        { type: 'new_booking', bookingId: data.id }
      );
      
      trackEvent(AnalyticsEvents.BOOKING_COMPLETED, {
        service: selectedService,
        category: selectedCategory,
        date: selectedDate,
        time: selectedTime,
        booking_id: data.id,
      });
      setBookingId(data.id);
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert(
        'Submission Failed',
        err?.message || 'Unable to submit your booking. Please try again or contact us directly.',
        [{ text: 'OK' }]
      );
    }
    setSubmitting(false);
  };


  if (submitted) {
    return (
      <View style={styles.container}>
        <Header title="Booking Confirmed" />
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>Booking Submitted!</Text>
          <Text style={styles.successDesc}>
            Thank you, {fullName}! Your booking for {selectedService} on {selectedDate} at {selectedTime} has been received.
          </Text>
          <Text style={styles.successNote}>
            We will contact you at {email} to confirm your appointment within 24 hours.
          </Text>
          <View style={styles.bookingSummary}>
            <View style={styles.summaryRow}>
              <Ionicons name="person-outline" size={16} color={COLORS.primary} />
              <Text style={styles.summaryText}>{fullName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="briefcase-outline" size={16} color={COLORS.primary} />
              <Text style={styles.summaryText}>{selectedCategory} - {selectedService}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
              <Text style={styles.summaryText}>{selectedDate} at {selectedTime}</Text>
            </View>
            {phone ? (
              <View style={styles.summaryRow}>
                <Ionicons name="call-outline" size={16} color={COLORS.primary} />
                <Text style={styles.summaryText}>{phone}</Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.proceedPaymentBtn}
            onPress={() => {
              router.push({
                pathname: '/checkout',
                params: {
                  bookingId,
                  serviceType: selectedService,
                  serviceCategory: selectedCategory,
                  preferredDate: selectedDate,
                },
              });
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="card-outline" size={20} color={COLORS.white} />
            <Text style={styles.proceedPaymentBtnText}>Proceed to Payment</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.skipPaymentBtn}
            onPress={() => {
              setSubmitted(false);
              setStep(1);
              setFullName('');
              setEmail('');
              setPhone('');
              setSelectedCategory('');
              setSelectedService('');
              setSelectedDate('');
              setSelectedTime('');
              setNotes('');
              setBookingId('');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.skipPaymentBtnText}>Skip for Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Book a Session" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Progress Steps */}
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map((s) => (
            <View key={s} style={styles.progressStep}>
              <View style={[styles.progressCircle, step >= s && styles.progressCircleActive]}>
                {step > s ? (
                  <Ionicons name="checkmark" size={16} color={COLORS.white} />
                ) : (
                  <Text style={[styles.progressNum, step >= s && styles.progressNumActive]}>{s}</Text>
                )}
              </View>
              <Text style={[styles.progressLabel, step >= s && styles.progressLabelActive]}>
                {['Details', 'Service', 'Schedule', 'Confirm'][s - 1]}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.formContainer}>
          {/* Step 1: Personal Details */}
          {step === 1 && (
            <View>
              <Text style={styles.stepTitle}>Personal Details</Text>
              <Text style={styles.stepDesc}>Tell us about yourself so we can reach you</Text>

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

              <TouchableOpacity
                style={styles.nextBtn}
                onPress={() => { if (validateStep1()) { trackEvent(AnalyticsEvents.BOOKING_STEP_COMPLETED, { step: 1 }); setStep(2); } }}
                activeOpacity={0.8}
              >
                <Text style={styles.nextBtnText}>Continue</Text>
                <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          )}

          {/* Step 2: Service Selection */}
          {step === 2 && (
            <View>
              <Text style={styles.stepTitle}>Select Service</Text>
              <Text style={styles.stepDesc}>Choose the service category and type</Text>

              <Text style={styles.label}>Service Category *</Text>
              <View style={styles.chipRow}>
                {SERVICE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setSelectedService('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {selectedCategory ? (
                <>
                  <Text style={styles.label}>Specific Service *</Text>
                  {categoryServices.map((service) => (
                    <TouchableOpacity
                      key={service.id}
                      style={[
                        styles.serviceOption,
                        selectedService === service.title && styles.serviceOptionActive,
                      ]}
                      onPress={() => setSelectedService(service.title)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={selectedService === service.title ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={selectedService === service.title ? COLORS.primary : COLORS.mediumGray}
                      />
                      <View style={styles.serviceOptionContent}>
                        <Text style={styles.serviceOptionTitle}>{service.title}</Text>
                        <Text style={styles.serviceOptionPrice}>{service.price}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              ) : null}

              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)} activeOpacity={0.8}>
                  <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.nextBtn}
                  onPress={() => { if (validateStep2()) { trackEvent(AnalyticsEvents.BOOKING_STEP_COMPLETED, { step: 2, service: selectedService, category: selectedCategory }); setStep(3); } }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.nextBtnText}>Continue</Text>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 3: Schedule */}
          {step === 3 && (
            <View>
              <Text style={styles.stepTitle}>Choose Schedule</Text>
              <Text style={styles.stepDesc}>Select your preferred date and time</Text>

              <Text style={styles.label}>Preferred Date *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
                {dates.map((d) => (
                  <TouchableOpacity
                    key={d.value}
                    style={[styles.dateCard, selectedDate === d.value && styles.dateCardActive]}
                    onPress={() => setSelectedDate(d.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.dateDay, selectedDate === d.value && styles.dateDayActive]}>
                      {d.day}
                    </Text>
                    <Text style={[styles.dateNum, selectedDate === d.value && styles.dateNumActive]}>
                      {d.date}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Preferred Time *</Text>
              <View style={styles.timeGrid}>
                {TIME_SLOTS.map((time) => (
                  <TouchableOpacity
                    key={time}
                    style={[styles.timeChip, selectedTime === time && styles.timeChipActive]}
                    onPress={() => setSelectedTime(time)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.timeText, selectedTime === time && styles.timeTextActive]}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Additional Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Any special requirements or details..."
                placeholderTextColor={COLORS.mediumGray}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={500}
              />

              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)} activeOpacity={0.8}>
                  <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.nextBtn}
                  onPress={() => { if (validateStep3()) { trackEvent(AnalyticsEvents.BOOKING_STEP_COMPLETED, { step: 3, date: selectedDate, time: selectedTime }); setStep(4); } }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.nextBtnText}>Review</Text>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 4: Confirmation */}
          {step === 4 && (
            <View>
              <Text style={styles.stepTitle}>Review & Confirm</Text>
              <Text style={styles.stepDesc}>Please review your booking details</Text>

              <View style={styles.reviewCard}>
                <View style={styles.reviewSection}>
                  <Text style={styles.reviewLabel}>Personal Details</Text>
                  <View style={styles.reviewRow}>
                    <Ionicons name="person-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewValue}>{fullName}</Text>
                  </View>
                  <View style={styles.reviewRow}>
                    <Ionicons name="mail-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewValue}>{email}</Text>
                  </View>
                  {phone ? (
                    <View style={styles.reviewRow}>
                      <Ionicons name="call-outline" size={16} color={COLORS.primary} />
                      <Text style={styles.reviewValue}>{phone}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.reviewDivider} />

                <View style={styles.reviewSection}>
                  <Text style={styles.reviewLabel}>Service</Text>
                  <View style={styles.reviewRow}>
                    <Ionicons name="briefcase-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewValue}>{selectedCategory} - {selectedService}</Text>
                  </View>
                </View>

                <View style={styles.reviewDivider} />

                <View style={styles.reviewSection}>
                  <Text style={styles.reviewLabel}>Schedule</Text>
                  <View style={styles.reviewRow}>
                    <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewValue}>{selectedDate}</Text>
                  </View>
                  <View style={styles.reviewRow}>
                    <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewValue}>{selectedTime}</Text>
                  </View>
                </View>

                {notes ? (
                  <>
                    <View style={styles.reviewDivider} />
                    <View style={styles.reviewSection}>
                      <Text style={styles.reviewLabel}>Notes</Text>
                      <Text style={styles.reviewNotes}>{notes}</Text>
                    </View>
                  </>
                ) : null}
              </View>

              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setStep(3)} activeOpacity={0.8}>
                  <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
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
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
                      <Text style={styles.submitBtnText}>Confirm Booking</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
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
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  progressStep: {
    alignItems: 'center',
    flex: 1,
  },
  progressCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  progressCircleActive: {
    backgroundColor: COLORS.primary,
  },
  progressNum: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  progressNumActive: {
    color: COLORS.white,
  },
  progressLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  progressLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  formContainer: {
    padding: SPACING.lg,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    marginTop: SPACING.md,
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
    minHeight: 100,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  serviceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: 8,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  serviceOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '08',
  },
  serviceOptionContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceOptionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  serviceOptionPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  dateScroll: {
    marginBottom: SPACING.md,
  },
  dateCard: {
    width: 64,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  dateCardActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateDay: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  dateDayActive: {
    color: 'rgba(255,255,255,0.7)',
  },
  dateNum: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  dateNumActive: {
    color: COLORS.white,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  timeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  timeTextActive: {
    color: COLORS.white,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xl,
    gap: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    gap: 6,
  },
  backBtnText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
    flex: 1,
    justifyContent: 'center',
  },
  nextBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
    flex: 1,
    justifyContent: 'center',
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  // Review
  reviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  reviewSection: {
    marginBottom: 4,
  },
  reviewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reviewValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  reviewDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SPACING.md,
  },
  reviewNotes: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  // Success
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  successIcon: {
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
    marginBottom: SPACING.sm,
  },
  successNote: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  bookingSummary: {
    backgroundColor: COLORS.primary + '08',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
    marginBottom: SPACING.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  proceedPaymentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: BORDER_RADIUS.md,
    gap: 8,
    marginBottom: SPACING.sm,
  },
  proceedPaymentBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  skipPaymentBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipPaymentBtnText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
