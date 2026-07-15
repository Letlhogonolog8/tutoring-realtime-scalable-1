// Receives Ozow Instant Transaction Notification (ITN) webhook,
// validates the SHA-512 hash, then updates booking and payment records.
// Deploy: supabase functions deploy ozow-notify

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function sha512(data: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    'SHA-512',
    new TextEncoder().encode(data)
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyNotifyHash(
  params: URLSearchParams,
  privateKey: string
): Promise<boolean> {
  const ordered = [
    'SiteCode', 'TransactionId', 'TransactionReference', 'Amount',
    'Status', 'Optional1', 'Optional2', 'Optional3', 'Optional4', 'Optional5',
    'Customer', 'CurrencyCode', 'IsTest', 'StatusMessage', 'SubStatus',
  ];

  const concatenated =
    ordered.map((k) => (params.get(k) ?? '').toLowerCase()).join('') +
    privateKey.toLowerCase();

  const computed = await sha512(concatenated);
  const received = (params.get('HashCheck') ?? '').toLowerCase();
  return computed === received;
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const privateKey = Deno.env.get('OZOW_PRIVATE_KEY') ?? '';
  const isTest = Deno.env.get('OZOW_IS_TEST') !== 'false';
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const rawBody = await req.text();
    const params = new URLSearchParams(rawBody);

    // Verify hash (skip in test mode)
    if (!isTest) {
      const valid = await verifyNotifyHash(params, privateKey);
      if (!valid) {
        console.error('[ozow-notify] Invalid hash');
        return new Response('Invalid hash', { status: 400 });
      }
    }

    const status = params.get('Status') ?? '';
    const transactionRef = params.get('TransactionReference') ?? '';
    const transactionId = params.get('TransactionId') ?? '';
    const amount = params.get('Amount') ?? '0';
    const bookingId = params.get('Optional1') ?? '';
    const userId = params.get('Optional2') ?? '';

    if (!transactionRef) {
      console.warn('[ozow-notify] Missing TransactionReference — skipping');
      return new Response('OK', { status: 200 });
    }

    if (status === 'Complete') {
      await supabase
        .from('payments')
        .update({
          status: 'confirmed',
          transaction_id: transactionId || transactionRef,
          confirmed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          metadata: {
            ozow_transaction_id: transactionId,
            amount_gross: amount,
            status,
          },
        })
        .eq('transaction_id', transactionRef);

      if (bookingId) {
        await supabase
          .from('bookings')
          .update({ status: 'confirmed', updated_at: new Date().toISOString() })
          .eq('id', bookingId);
      }

      if (userId) {
        const { data: userTokens } = await supabase.rpc('get_user_push_tokens_for_admin', {
          p_user_id: userId,
        });

        if (userTokens && (userTokens as string[]).length > 0) {
          await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              (userTokens as string[])
                .filter((t) => t.startsWith('ExponentPushToken['))
                .map((token) => ({
                  to: token,
                  title: 'Payment Confirmed!',
                  body: 'Your instant EFT payment has been received and your booking is confirmed.',
                  data: { type: 'payment_confirmed', bookingId },
                  sound: 'default',
                }))
            ),
          });
        }
      }
    } else if (status === 'Cancelled' || status === 'Error') {
      await supabase
        .from('payments')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('transaction_id', transactionRef);
    }

    return new Response('OK', { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[ozow-notify] Error:', message);
    return new Response('Internal error', { status: 500 });
  }
});
