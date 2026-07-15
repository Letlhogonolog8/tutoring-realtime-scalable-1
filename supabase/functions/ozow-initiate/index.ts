// Creates an Ozow Instant EFT payment request server-side.
// Deploy: supabase functions deploy ozow-initiate
//
// Required secrets (set via: supabase secrets set KEY=value):
//   OZOW_SITE_CODE    - your Ozow site code
//   OZOW_PRIVATE_KEY  - your Ozow private key (for hash)
//   OZOW_API_KEY      - your Ozow API key (request header)
//   OZOW_IS_TEST      - "true" for sandbox, "false" for live
//   APP_BASE_URL      - e.g. https://tutoring-realtime-scalable-1.expo.app

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://tutoring-realtime-scalable-1.expo.app',
  'http://localhost:8081',
  'http://localhost:19006',
  'exp://localhost:8081',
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

async function sha512(data: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    'SHA-512',
    new TextEncoder().encode(data)
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function buildHashCheck(
  fields: Record<string, string>,
  privateKey: string
): Promise<string> {
  const ordered = [
    'SiteCode', 'CountryCode', 'CurrencyCode', 'Amount',
    'TransactionReference', 'BankReference',
    'Optional1', 'Optional2', 'Optional3', 'Optional4', 'Optional5',
    'Customer', 'CancelUrl', 'ErrorUrl', 'SuccessUrl', 'NotifyUrl', 'IsTest',
  ];

  const concatenated =
    ordered.map((k) => (fields[k] ?? '').toLowerCase()).join('') +
    privateKey.toLowerCase();

  return sha512(concatenated);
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

    const { bookingId, serviceType, amount, buyerEmail } = await req.json();

    const siteCode = Deno.env.get('OZOW_SITE_CODE')!;
    const privateKey = Deno.env.get('OZOW_PRIVATE_KEY')!;
    const apiKey = Deno.env.get('OZOW_API_KEY')!;
    const isTest = Deno.env.get('OZOW_IS_TEST') !== 'false';
    const appBaseUrl =
      Deno.env.get('APP_BASE_URL') ?? 'https://tutoring-realtime-scalable-1.expo.app';

    const ozowApiBase = isTest
      ? 'https://stagingapi.ozow.com'
      : 'https://api.ozow.com';

    const transactionRef = `${bookingId}-${Date.now()}`;
    const amountStr = Number(amount).toFixed(2);
    const notifyUrl = `${supabaseUrl}/functions/v1/ozow-notify`;

    const fields: Record<string, string> = {
      SiteCode: siteCode,
      CountryCode: 'ZA',
      CurrencyCode: 'ZAR',
      Amount: amountStr,
      TransactionReference: transactionRef,
      BankReference: `TutorConnect-${bookingId.slice(0, 8)}`,
      Optional1: bookingId,
      Optional2: user.id,
      Optional3: '',
      Optional4: '',
      Optional5: '',
      Customer: buyerEmail ?? '',
      CancelUrl: `${appBaseUrl}/payment-cancel`,
      ErrorUrl: `${appBaseUrl}/payment-error`,
      SuccessUrl: `${appBaseUrl}/payment-success`,
      NotifyUrl: notifyUrl,
      IsTest: isTest ? 'true' : 'false',
    };

    const hashCheck = await buildHashCheck(fields, privateKey);

    const requestBody = { ...fields, HashCheck: hashCheck };

    const ozowRes = await fetch(`${ozowApiBase}/postpaymentrequest`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ApiKey: apiKey,
      },
      body: JSON.stringify(requestBody),
    });

    if (!ozowRes.ok) {
      const errText = await ozowRes.text();
      throw new Error(`Ozow error ${ozowRes.status}: ${errText}`);
    }

    const ozowData = await ozowRes.json();

    if (!ozowData.url) {
      throw new Error(ozowData.errorMessage ?? 'Ozow did not return a payment URL.');
    }

    await supabase.from('payments').insert({
      booking_id: bookingId,
      user_id: user.id,
      amount: Number(amount),
      payment_method: 'ozow',
      status: 'pending',
      transaction_id: transactionRef,
      notes: `Ozow Instant EFT: ${serviceType}`,
    });

    return new Response(
      JSON.stringify({
        paymentUrl: ozowData.url,
        paymentRequestId: ozowData.paymentRequestId ?? null,
        isTest,
      }),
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
