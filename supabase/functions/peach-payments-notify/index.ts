// Receives Peach Payments webhook (ITN), validates the HMAC-SHA256 signature,
// then updates the booking and payment records accordingly.
// Deploy: supabase functions deploy peach-payments-notify
//
// Required secrets:
//   PEACH_API_KEY   - used to verify the X-Peach-Signature header

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function verifyHmac(secret: string, rawBody: string, signature: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = Uint8Array.from(
      signature.match(/.{1,2}/g)!.map((b) => parseInt(b, 16))
    );
    return await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(rawBody));
  } catch {
    return false;
  }
}

function isSuccessCode(code: string): boolean {
  return (
    code.startsWith('000.000') ||
    code.startsWith('000.100') ||
    code === '000.200.000' ||
    code === '000.200.100'
  );
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const apiKey = Deno.env.get('PEACH_API_KEY') ?? '';
  const isSandbox = Deno.env.get('PEACH_SANDBOX') !== 'false';
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const rawBody = await req.text();

    // Verify HMAC-SHA256 signature from Peach Payments (skip in sandbox)
    if (!isSandbox) {
      const signature = req.headers.get('X-Peach-Signature') ?? '';
      const valid = await verifyHmac(apiKey, rawBody, signature);
      if (!valid) {
        console.error('[peach-payments-notify] Invalid HMAC signature');
        return new Response('Invalid signature', { status: 400 });
      }
    }

    const event = JSON.parse(rawBody);

    // Peach sends { type: "PAYMENT", payload: { ... } }
    const payload = event?.payload ?? event;

    const resultCode: string = payload?.result?.code ?? payload?.resultCode ?? '';
    const merchantTransactionId: string =
      payload?.merchantTransactionId ?? payload?.merchant?.transactionId ?? '';
    const pfPaymentId: string = payload?.id ?? '';
    const amountGross: string = payload?.amount ?? '0';
    const bookingId: string =
      payload?.customParameters?.bookingId ?? payload?.custom_parameters?.bookingId ?? '';
    const userId: string =
      payload?.customParameters?.userId ?? payload?.custom_parameters?.userId ?? '';

    if (!merchantTransactionId) {
      console.warn('[peach-payments-notify] Missing merchantTransactionId — skipping');
      return new Response('OK', { status: 200 });
    }

    if (isSuccessCode(resultCode)) {
      await supabase
        .from('payments')
        .update({
          status: 'confirmed',
          transaction_id: pfPaymentId || merchantTransactionId,
          confirmed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          metadata: {
            peach_payment_id: pfPaymentId,
            result_code: resultCode,
            amount_gross: amountGross,
          },
        })
        .eq('transaction_id', merchantTransactionId);

      if (bookingId) {
        await supabase
          .from('bookings')
          .update({ status: 'confirmed', updated_at: new Date().toISOString() })
          .eq('id', bookingId);
      }

      // Notify the user via push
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
                  body: 'Your payment has been received and your booking is confirmed.',
                  data: { type: 'payment_confirmed', bookingId },
                  sound: 'default',
                }))
            ),
          });
        }
      }
    } else if (
      resultCode.startsWith('800.') ||
      resultCode.startsWith('000.400') ||
      resultCode === ''
    ) {
      // Failed / cancelled / pending — mark as failed
      await supabase
        .from('payments')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('transaction_id', merchantTransactionId);
    }

    return new Response('OK', { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[peach-payments-notify] Error:', message);
    return new Response('Internal error', { status: 500 });
  }
});
