import { Linking } from 'react-native';
import { supabase } from './supabase';

export interface PayFastInitiateParams {
  bookingId: string;
  serviceType: string;
  amount: number;
  buyerEmail: string;
  buyerFirstName: string;
  buyerLastName?: string;
}

export interface PayFastInitiateResult {
  success: boolean;
  error?: string;
}

export async function initiatePayFastPayment(
  params: PayFastInitiateParams
): Promise<PayFastInitiateResult> {
  try {
    const { data, error } = await supabase.functions.invoke('payfast-initiate', {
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

    const { payfastUrl, params: pfParams } = data as {
      payfastUrl: string;
      params: Record<string, string>;
    };

    // Build the PayFast redirect URL with all params as query string
    const query = Object.entries(pfParams)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

    const fullUrl = `${payfastUrl}?${query}`;
    const supported = await Linking.canOpenURL(fullUrl);

    if (!supported) {
      return { success: false, error: 'Unable to open payment page on this device.' };
    }

    await Linking.openURL(fullUrl);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'PayFast initiation failed.';
    return { success: false, error: message };
  }
}
