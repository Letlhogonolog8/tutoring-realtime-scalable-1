// Supabase Edge Function: payfast-initiate
// Generates a signed PayFast payment form payload.
// Deploy: supabase functions deploy payfast-initiate
//
// Required secrets (set via: supabase secrets set KEY=value):
//   PAYFAST_MERCHANT_ID
//   PAYFAST_MERCHANT_KEY
//   PAYFAST_PASSPHRASE          (leave blank if not set in PayFast dashboard)
//   PAYFAST_SANDBOX             set to "true" for sandbox, "false" for live

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHash } from 'https://deno.land/std@0.168.0/node/crypto.ts';

const ALLOWED_ORIGINS = [
  'https://tutoring-realtime-scalable-1.expo.app',
  'http://localhost:8081',
  'http://localhost:19006',
];

function corsHeaders(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function md5(data: string): string {
  return createHash('md5').update(data).digest('hex');
}

function buildSignature(params: Record<string, string>, passphrase: string): string {
  const ordered = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');

  const withPassphrase = passphrase ? `${ordered}&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, '+')}` : ordered;
  return md5(withPassphrase);
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = corsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const { bookingId, serviceType, amount, buyerEmail, buyerFirstName, buyerLastName } = await req.json();

    const merchantId = Deno.env.get('PAYFAST_MERCHANT_ID')!;
    const merchantKey = Deno.env.get('PAYFAST_MERCHANT_KEY')!;
    const passphrase = Deno.env.get('PAYFAST_PASSPHRASE') ?? '';
    const isSandbox = Deno.env.get('PAYFAST_SANDBOX') === 'true';
    const appBaseUrl = Deno.env.get('APP_BASE_URL') ?? 'https://tutoring-realtime-scalable-1.expo.app';

    const payfastHost = isSandbox
      ? 'https://sandbox.payfast.co.za/eng/process'
      : 'https://www.payfast.co.za/eng/process';

    const itemName = `Tutoring: ${serviceType}`.slice(0, 100);
    const amountStr = Number(amount).toFixed(2);
    const mPaymentId = `${bookingId}-${Date.now()}`;

    const params: Record<string, string> = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      return_url: `${appBaseUrl}/payment-success`,
      cancel_url: `${appBaseUrl}/payment-cancel`,
      notify_url: `${supabaseUrl}/functions/v1/payfast-notify`,
      name_first: buyerFirstName ?? '',
      name_last: buyerLastName ?? '',
      email_address: buyerEmail,
      m_payment_id: mPaymentId,
      amount: amountStr,
      item_name: itemName,
      custom_str1: bookingId,
      custom_str2: user.id,
    };

    const signature = buildSignature(params, passphrase);
    params.signature = signature;

    // Persist a pending payment record
    await supabase.from('payments').insert({
      booking_id: bookingId,
      user_id: user.id,
      amount: Number(amount),
      payment_method: 'payfast',
      status: 'pending',
      transaction_id: mPaymentId,
      notes: `PayFast: ${serviceType}`,
    });

    return new Response(
      JSON.stringify({ payfastUrl: payfastHost, params, isSandbox }),
      { headers: { ...headers, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
});
