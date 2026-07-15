import { Linking } from 'react-native';
import { supabase } from './supabase';

export interface PeachInitiateParams {
  bookingId: string;
  serviceType: string;
  amount: number;
  buyerEmail: string;
  buyerFirstName: string;
  buyerLastName?: string;
}

export interface PeachInitiateResult {
  success: boolean;
  error?: string;
}

export async function initiatePeachPayment(
  params: PeachInitiateParams
): Promise<PeachInitiateResult> {
  try {
    const { data, error } = await supabase.functions.invoke('peach-payments-initiate', {
      body: {
        bookingId: params.bookingId,
        serviceType: params.serviceType,
        amount: params.amount,
        buyerEmail: params.buyerEmail,
        buyerFirstName: params.buyerFirstName,
        buyerLastName: params.buyerLastName ?? '',
      },
    });

    if (error) throw error;

    const { redirectUrl } = data as { redirectUrl: string; checkoutId: string; isSandbox: boolean };

    if (!redirectUrl) {
      return { success: false, error: 'No checkout URL returned from Peach Payments.' };
    }

    const supported = await Linking.canOpenURL(redirectUrl);
    if (!supported) {
      return { success: false, error: 'Unable to open payment page on this device.' };
    }

    await Linking.openURL(redirectUrl);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Peach Payments initiation failed.';
    return { success: false, error: message };
  }
}
