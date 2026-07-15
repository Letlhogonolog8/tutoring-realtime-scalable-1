// Initiates a Peach Payments hosted checkout session server-side.
// Deploy: supabase functions deploy peach-payments-initiate
//
// Required secrets (set via: supabase secrets set KEY=value):
//   PEACH_ENTITY_ID       - your Peach Payments entity ID
//   PEACH_API_KEY         - your Peach Payments secret API key
//   PEACH_SANDBOX         - "true" for sandbox, "false" for live
//   APP_BASE_URL          - e.g. https://tutoring-realtime-scalable-1.expo.app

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

function nonce(): string {
  return crypto.randomUUID().replace(/-/g, '');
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

    const { bookingId, serviceType, amount, buyerEmail, buyerFirstName, buyerLastName } =
      await req.json();

    const entityId = Deno.env.get('PEACH_ENTITY_ID')!;
    const apiKey = Deno.env.get('PEACH_API_KEY')!;
    const isSandbox = Deno.env.get('PEACH_SANDBOX') !== 'false';
    const appBaseUrl =
      Deno.env.get('APP_BASE_URL') ?? 'https://tutoring-realtime-scalable-1.expo.app';

    const peachBase = isSandbox
      ? 'https://testsecure.peachpayments.com'
      : 'https://secure.peachpayments.com';

    const merchantTransactionId = `${bookingId}-${Date.now()}`;
    const amountStr = Number(amount).toFixed(2);
    const webhookUrl = `${supabaseUrl}/functions/v1/peach-payments-notify`;

    const body = {
      authentication: { entityId },
      amount: amountStr,
      currency: 'ZAR',
      paymentType: 'DB',
      nonce: nonce(),
      shopperResultUrl: `${appBaseUrl}/payment-result`,
      webhookUrl,
      merchant: {
        name: 'TutorConnect',
        transactionId: merchantTransactionId,
      },
      customer: {
        email: buyerEmail ?? '',
        givenName: buyerFirstName ?? 'Client',
        surname: buyerLastName ?? '',
      },
      customParameters: {
        bookingId,
        userId: user.id,
      },
    };

    const peachRes = await fetch(`${peachBase}/checkout/initiate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Referer: appBaseUrl,
      },
      body: JSON.stringify(body),
    });

    if (!peachRes.ok) {
      const errText = await peachRes.text();
      throw new Error(`Peach Payments error ${peachRes.status}: ${errText}`);
    }

    const peachData = await peachRes.json();

    if (!peachData.redirectUrl && !peachData.checkoutId) {
      throw new Error('Peach Payments did not return a checkout URL.');
    }

    const redirectUrl =
      peachData.redirectUrl ??
      `${peachBase}/checkout?checkoutId=${peachData.checkoutId}&theme=default`;

    await supabase.from('payments').insert({
      booking_id: bookingId,
      user_id: user.id,
      amount: Number(amount),
      payment_method: 'peach_payments',
      status: 'pending',
      transaction_id: merchantTransactionId,
      notes: `Peach Payments: ${serviceType}`,
    });

    return new Response(
      JSON.stringify({ redirectUrl, checkoutId: peachData.checkoutId, isSandbox }),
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
