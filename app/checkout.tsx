import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { trackScreen, trackEvent } from '../lib/analytics';
import { supabase } from '../lib/supabase';

import Header from '../components/Header';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';
import { useAuth } from '../lib/auth';
import {
  getPaymentMethods,
  createPayment,
  calculateServicePrice,
  formatCurrency,
  uploadPaymentProof,
  PaymentMethod,
  Payment,
} from '../lib/payments';
import { notifyAdmins } from '../lib/push';

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  
  const bookingId = params.bookingId as string | undefined;
  const serviceType = params.serviceType as string;
  const serviceCategory = params.serviceCategory as string;
  const preferredDate = params.preferredDate as string;

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [paymentProofName, setPaymentProofName] = useState('');
  const [liveStatus, setLiveStatus] = useState<Payment['status'] | null>(null);
  const realtimeChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const servicePrice = calculateServicePrice(serviceType);
  const vatAmount = servicePrice * 0.15;
  const totalAmount = servicePrice + vatAmount;

  useEffect(() => {
    trackScreen('Checkout');
    trackEvent('checkout_opened', { service_type: serviceType, amount: calculateServicePrice(serviceType) });
    loadPaymentMethods();
  }, [serviceType]);

  useEffect(() => {
    if (!payment?.id) return;

    setLiveStatus(payment.status as Payment['status']);

    const channel = supabase
      .channel(`payment-status-${payment.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'payments',
          filter: `id=eq.${payment.id}`,
        },
        (payload) => {
          const updated = payload.new as Payment;
          setLiveStatus(updated.status);
          setPayment((prev) => prev ? { ...prev, ...updated } : prev);
        }
      )
      .subscribe();

    realtimeChannelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment?.id]);

  const loadPaymentMethods = async () => {
    setLoading(true);
    const { data, error } = await getPaymentMethods();
    if (data && !error) {
      setPaymentMethods(data);
      if (data.length > 0) {
        setSelectedMethod(data[0]);
      }
    }
    setLoading(false);
  };

  const handleProceedToPayment = async () => {
    if (!selectedMethod) {
      Alert.alert('Select Payment Method', 'Please select a payment method to continue.');
      return;
    }

    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to proceed with payment.');
      return;
    }

    setProcessing(true);
    try {
      trackEvent('payment_initiated', {
        payment_method: selectedMethod.type,
        amount: totalAmount,
        service_type: serviceType,
      });

      const { data, error } = await createPayment({
        bookingId: bookingId!,
        amount: totalAmount,
        paymentMethod: selectedMethod.type,
        notes: `Payment for ${serviceType}`,
      });

      if (error) throw error;

      setPayment(data);
      setShowSuccess(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create payment. Please try again.');
    }
    setProcessing(false);
  };

  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', `${label} copied to clipboard`);
  };

  const handleUploadPaymentProof = async () => {
    if (!payment) {
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      setUploadingProof(true);

      const { success, error } = await uploadPaymentProof(payment.id, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || undefined,
      });

      if (!success) {
        Alert.alert('Upload Failed', error || 'Failed to upload proof of payment.');
        return;
      }

      setPaymentProofName(asset.name);
      Alert.alert('Uploaded', 'Proof of payment uploaded successfully.');

      notifyAdmins(
        'Proof of Payment Uploaded',
        `A client has uploaded proof of payment for booking ${bookingId}. Please review and confirm.`,
        { type: 'new_payment_proof', bookingId: bookingId!, paymentId: payment.id }
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setUploadingProof(false);
    }
  };

  if (!bookingId) {
    return (
      <View style={styles.container}>
        <Header title="Checkout" />
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle-outline" size={56} color={COLORS.error} />
          <Text style={[styles.loadingText, { color: COLORS.error, marginTop: SPACING.md }]}>
            Invalid checkout link. Please go back and try booking again.
          </Text>
          <TouchableOpacity
            style={[styles.proceedBtn, { marginTop: SPACING.lg, backgroundColor: COLORS.primary }]}
            onPress={() => router.replace('/(tabs)/booking')}
            activeOpacity={0.8}
          >
            <Text style={styles.proceedBtnText}>Back to Booking</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Checkout" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading payment options...</Text>
        </View>
      </View>
    );
  }

  if (showSuccess && payment) {
    return (
      <View style={styles.container}>
        <Header title="Payment Instructions" />
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
            </View>
            <Text style={styles.successTitle}>Payment Created!</Text>
            <Text style={styles.successDesc}>
              Your payment reference has been generated. Please complete the payment using the details below.
            </Text>

            {liveStatus && (
              <View style={[styles.statusBadge, liveStatus === 'confirmed' || liveStatus === 'completed' ? styles.statusBadgeSuccess : styles.statusBadgePending]}>
                <Ionicons
                  name={liveStatus === 'confirmed' || liveStatus === 'completed' ? 'checkmark-circle' : 'time-outline'}
                  size={16}
                  color={liveStatus === 'confirmed' || liveStatus === 'completed' ? COLORS.success : COLORS.warning}
                />
                <Text style={[styles.statusBadgeText, { color: liveStatus === 'confirmed' || liveStatus === 'completed' ? COLORS.success : COLORS.warning }]}>
                  {liveStatus === 'confirmed' ? 'Payment Confirmed' : liveStatus === 'completed' ? 'Payment Complete' : 'Awaiting Confirmation'}
                </Text>
              </View>
            )}

            {/* Payment Reference Card */}
            <View style={styles.referenceCard}>
              <Text style={styles.referenceLabel}>Payment Reference</Text>
              <View style={styles.referenceRow}>
                <Text style={styles.referenceValue}>{payment.payment_reference}</Text>
                <TouchableOpacity
                  onPress={() => copyToClipboard(payment.payment_reference, 'Payment reference')}
                  style={styles.copyBtn}
                >
                  <Ionicons name="copy-outline" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.referenceNote}>Use this reference when making payment</Text>
            </View>

            {/* Amount Card */}
            <View style={styles.amountCard}>
              <Text style={styles.amountLabel}>Amount to Pay</Text>
              <Text style={styles.amountValue}>{formatCurrency(totalAmount)}</Text>
            </View>

            {/* Bank Details (if EFT) */}
            {selectedMethod?.type === 'eft' && selectedMethod.bank_details && (
              <View style={styles.bankDetailsCard}>
                <Text style={styles.bankDetailsTitle}>Bank Transfer Details</Text>
                
                <View style={styles.bankDetailRow}>
                  <Text style={styles.bankDetailLabel}>Bank Name</Text>
                  <View style={styles.bankDetailValueRow}>
                    <Text style={styles.bankDetailValue}>{selectedMethod.bank_details.bank_name}</Text>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedMethod.bank_details!.bank_name, 'Bank name')}
                    >
                      <Ionicons name="copy-outline" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.bankDetailRow}>
                  <Text style={styles.bankDetailLabel}>Account Name</Text>
                  <View style={styles.bankDetailValueRow}>
                    <Text style={styles.bankDetailValue}>{selectedMethod.bank_details.account_name}</Text>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedMethod.bank_details!.account_name, 'Account name')}
                    >
                      <Ionicons name="copy-outline" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.bankDetailRow}>
                  <Text style={styles.bankDetailLabel}>Account Number</Text>
                  <View style={styles.bankDetailValueRow}>
                    <Text style={styles.bankDetailValue}>{selectedMethod.bank_details.account_number}</Text>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedMethod.bank_details!.account_number, 'Account number')}
                    >
                      <Ionicons name="copy-outline" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.bankDetailRow}>
                  <Text style={styles.bankDetailLabel}>Branch Code</Text>
                  <View style={styles.bankDetailValueRow}>
                    <Text style={styles.bankDetailValue}>{selectedMethod.bank_details.branch_code}</Text>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedMethod.bank_details!.branch_code, 'Branch code')}
                    >
                      <Ionicons name="copy-outline" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.bankDetailRow}>
                  <Text style={styles.bankDetailLabel}>Account Type</Text>
                  <Text style={styles.bankDetailValue}>{selectedMethod.bank_details.account_type}</Text>
                </View>
              </View>
            )}

            {/* Instructions */}
            <View style={styles.instructionsCard}>
              <View style={styles.instructionsHeader}>
                <Ionicons name="information-circle" size={20} color={COLORS.primary} />
                <Text style={styles.instructionsTitle}>Next Steps</Text>
              </View>
              <Text style={styles.instructionText}>
                1. Make the payment using the bank details above{'\n'}
                2. Use the payment reference: {payment.payment_reference}{'\n'}
                3. We'll confirm your payment within 24 hours{'\n'}
                4. You'll receive a confirmation notification
              </Text>
            </View>

            <View style={styles.proofCard}>
              <View style={styles.instructionsHeader}>
                <Ionicons name="cloud-upload-outline" size={20} color={COLORS.primary} />
                <Text style={styles.instructionsTitle}>Proof of Payment</Text>
              </View>
              <Text style={styles.instructionText}>
                Upload your EFT proof to speed up manual verification.
              </Text>
              {paymentProofName ? (
                <Text style={styles.proofFileName}>Uploaded: {paymentProofName}</Text>
              ) : null}
              <TouchableOpacity
                style={[styles.uploadProofBtn, uploadingProof && { opacity: 0.7 }]}
                onPress={handleUploadPaymentProof}
                disabled={uploadingProof}
                activeOpacity={0.8}
              >
                {uploadingProof ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="attach-outline" size={18} color={COLORS.white} />
                    <Text style={styles.uploadProofBtnText}>
                      {paymentProofName ? 'Replace Proof of Payment' : 'Upload Proof of Payment'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.doneBtnText}>View My Bookings</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Checkout" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Service Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Service Summary</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Ionicons name="briefcase-outline" size={18} color={COLORS.primary} />
                <Text style={styles.summaryText}>{serviceType}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Ionicons name="folder-outline" size={18} color={COLORS.primary} />
                <Text style={styles.summaryText}>{serviceCategory}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
                <Text style={styles.summaryText}>{preferredDate}</Text>
              </View>
            </View>
          </View>

          {/* Price Breakdown */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Price Breakdown</Text>
            <View style={styles.priceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Service Fee</Text>
                <Text style={styles.priceValue}>{formatCurrency(servicePrice)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>VAT (15%)</Text>
                <Text style={styles.priceValue}>{formatCurrency(vatAmount)}</Text>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceRow}>
                <Text style={styles.priceTotalLabel}>Total Amount</Text>
                <Text style={styles.priceTotalValue}>{formatCurrency(totalAmount)}</Text>
              </View>
            </View>
          </View>

          {/* Payment Methods */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.methodCard,
                  selectedMethod?.id === method.id && styles.methodCardActive,
                ]}
                onPress={() => setSelectedMethod(method)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={selectedMethod?.id === method.id ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={selectedMethod?.id === method.id ? COLORS.primary : COLORS.mediumGray}
                />
                <View style={styles.methodContent}>
                  <Text style={styles.methodName}>{method.name}</Text>
                  <Text style={styles.methodDesc}>{method.description}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Selected Method Instructions */}
          {selectedMethod && (
            <View style={styles.section}>
              <View style={styles.instructionsCard}>
                <View style={styles.instructionsHeader}>
                  <Ionicons name="information-circle" size={20} color={COLORS.primary} />
                  <Text style={styles.instructionsTitle}>Payment Instructions</Text>
                </View>
                <Text style={styles.instructionText}>{selectedMethod.instructions}</Text>
              </View>
            </View>
          )}

          {/* Proceed Button */}
          <TouchableOpacity
            style={[styles.proceedBtn, processing && { opacity: 0.7 }]}
            onPress={handleProceedToPayment}
            disabled={processing || !selectedMethod}
            activeOpacity={0.8}
          >
            {processing ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Text style={styles.proceedBtnText}>Proceed to Payment</Text>
                <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.offWhite },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  loadingText: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm },
  content: { padding: SPACING.lg },
  section: { marginBottom: SPACING.lg },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.md },
  
  // Summary
  summaryCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, gap: 10, ...SHADOWS.small },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryText: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '500' },
  
  // Price
  priceCard: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, ...SHADOWS.small },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  priceLabel: { fontSize: 14, color: COLORS.textSecondary },
  priceValue: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '600' },
  priceDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 8 },
  priceTotalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  priceTotalValue: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  
  // Methods
  methodCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: COLORS.lightGray },
  methodCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '08' },
  methodContent: { flex: 1 },
  methodName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  methodDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  
  // Instructions
  instructionsCard: { backgroundColor: COLORS.primary + '10', borderRadius: BORDER_RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.primary + '30' },
  instructionsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  instructionsTitle: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  instructionText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  
  // Proceed Button
  proceedBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: BORDER_RADIUS.md, gap: 8, marginTop: SPACING.md },
  proceedBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  
  // Success
  successContainer: { padding: SPACING.lg, alignItems: 'center' },
  successIcon: { marginBottom: SPACING.md },
  successTitle: { fontSize: 24, fontWeight: '900', color: COLORS.textPrimary, marginBottom: 8 },
  successDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: SPACING.lg },
  
  referenceCard: { width: '100%', backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, ...SHADOWS.medium },
  referenceLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginBottom: 8 },
  referenceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  referenceValue: { fontSize: 24, fontWeight: '900', color: COLORS.white, letterSpacing: 2 },
  copyBtn: { padding: 8 },
  referenceNote: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 8 },
  
  amountCard: { width: '100%', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, alignItems: 'center', ...SHADOWS.small },
  amountLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600', marginBottom: 4 },
  amountValue: { fontSize: 32, fontWeight: '900', color: COLORS.primary },
  
  bankDetailsCard: { width: '100%', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, ...SHADOWS.small },
  bankDetailsTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.md },
  bankDetailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  bankDetailLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  bankDetailValueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bankDetailValue: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '600' },
  proofCard: { width: '100%', backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, ...SHADOWS.small },
  proofFileName: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '600', marginTop: SPACING.sm, marginBottom: SPACING.sm },
  uploadProofBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, paddingVertical: 14, gap: 8, marginTop: SPACING.sm },
  uploadProofBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  
  doneBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: BORDER_RADIUS.md, marginTop: SPACING.md },
  doneBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },

  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: BORDER_RADIUS.full, borderWidth: 1, marginBottom: SPACING.md },
  statusBadgePending: { backgroundColor: '#FEF3C7', borderColor: COLORS.warning },
  statusBadgeSuccess: { backgroundColor: '#D1FAE5', borderColor: COLORS.success },
  statusBadgeText: { fontSize: 13, fontWeight: '700' },
});

