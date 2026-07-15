import { Linking } from 'react-native';
import { supabase } from './supabase';

export interface OzowInitiateParams {
  bookingId: string;
  serviceType: string;
  amount: number;
  buyerEmail: string;
}

export interface OzowInitiateResult {
  success: boolean;
  error?: string;
}

export async function initiateOzowPayment(
  params: OzowInitiateParams
): Promise<OzowInitiateResult> {
  try {
    const { data, error } = await supabase.functions.invoke('ozow-initiate', {
      body: {
        bookingId: params.bookingId,
        serviceType: params.serviceType,
        amount: params.amount,
        buyerEmail: params.buyerEmail,
      },
    });

    if (error) throw error;

    const { paymentUrl } = data as { paymentUrl: string; paymentRequestId: string; isTest: boolean };

    if (!paymentUrl) {
      return { success: false, error: 'No payment URL returned from Ozow.' };
    }

    const supported = await Linking.canOpenURL(paymentUrl);
    if (!supported) {
      return { success: false, error: 'Unable to open Ozow payment page on this device.' };
    }

    await Linking.openURL(paymentUrl);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Ozow payment initiation failed.';
    return { success: false, error: message };
  }
}
