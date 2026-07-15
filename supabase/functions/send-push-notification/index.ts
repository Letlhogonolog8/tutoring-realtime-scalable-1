// Supabase Edge Function: send-push-notification
// Handles all Expo push notification delivery server-side.
// Deploy: supabase functions deploy send-push-notification

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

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

interface PushPayload {
  target: 'admins' | 'user';
  userId?: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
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

    // Verify the calling user is authenticated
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

    const payload: PushPayload = await req.json();
    const { target, userId, title, body, data } = payload;

    let tokens: string[] = [];

    if (target === 'admins') {
      const { data: adminTokens } = await supabase.rpc('get_admin_push_tokens');
      tokens = (adminTokens as string[] | null) ?? [];
    } else if (target === 'user' && userId) {
      const { data: userTokens } = await supabase.rpc('get_user_push_tokens_for_admin', {
        p_user_id: userId,
      });
      tokens = (userTokens as string[] | null) ?? [];
    }

    const validTokens = tokens.filter((t) => t.startsWith('ExponentPushToken['));

    if (validTokens.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), {
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const messages = validTokens.map((token) => ({
      to: token,
      title,
      body,
      data: data ?? {},
      sound: 'default',
      channelId: 'default',
    }));

    const expoRes = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const result = await expoRes.json();

    return new Response(JSON.stringify({ sent: validTokens.length, result }), {
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
});
