// Supabase Edge Function: payfast-notify
// Receives PayFast ITN (Instant Transaction Notification) webhook,
// validates the signature + payment status, then updates the booking and payment records.
// Deploy: supabase functions deploy payfast-notify

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHash } from 'https://deno.land/std@0.168.0/node/crypto.ts';

function md5(data: string): string {
  return createHash('md5').update(data).digest('hex');
}

function validateSignature(body: string, passphrase: string, receivedSignature: string): boolean {
  const params = new URLSearchParams(body);
  params.delete('signature');

  const ordered = Array.from(params.entries())
    .map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%20/g, '+')}`)
    .join('&');

  const withPassphrase = passphrase ? `${ordered}&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, '+')}` : ordered;
  const computed = md5(withPassphrase);
  return computed === receivedSignature;
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const passphrase = Deno.env.get('PAYFAST_PASSPHRASE') ?? '';
  const isSandbox = Deno.env.get('PAYFAST_SANDBOX') === 'true';
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const rawBody = await req.text();
    const params = new URLSearchParams(rawBody);

    const receivedSignature = params.get('signature') ?? '';
    const paymentStatus = params.get('payment_status') ?? '';
    const mPaymentId = params.get('m_payment_id') ?? '';
    const pfPaymentId = params.get('pf_payment_id') ?? '';
    const amountGross = params.get('amount_gross') ?? '0';
    const bookingId = params.get('custom_str1') ?? '';
    const userId = params.get('custom_str2') ?? '';

    // Validate signature
    if (!validateSignature(rawBody, passphrase, receivedSignature)) {
      console.error('[payfast-notify] Invalid signature');
      return new Response('Invalid signature', { status: 400 });
    }

    // Verify source IP is PayFast (skip in sandbox)
    if (!isSandbox) {
      const payfastIPs = ['197.97.145.144', '197.97.145.145', '197.97.145.146', '197.97.145.147'];
      const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
      if (!payfastIPs.includes(clientIP)) {
        console.error('[payfast-notify] Untrusted IP:', clientIP);
        return new Response('Untrusted IP', { status: 403 });
      }
    }

    if (paymentStatus === 'COMPLETE') {
      // Update payment record
      await supabase
        .from('payments')
        .update({
          status: 'confirmed',
          transaction_id: pfPaymentId,
          confirmed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          metadata: { payfast_payment_id: pfPaymentId, amount_gross: amountGross },
        })
        .eq('transaction_id', mPaymentId);

      // Update booking status
      await supabase
        .from('bookings')
        .update({ status: 'confirmed', updated_at: new Date().toISOString() })
        .eq('id', bookingId);

      // Notify the user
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
    } else if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
      await supabase
        .from('payments')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('transaction_id', mPaymentId);
    }

    return new Response('OK', { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[payfast-notify] Error:', message);
    return new Response('Internal error', { status: 500 });
  }
});
