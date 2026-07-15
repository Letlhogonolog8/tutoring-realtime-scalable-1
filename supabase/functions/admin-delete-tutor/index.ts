// Edge Function: admin-delete-tutor
// Deletes a tutor record, resets profile role to 'user', and removes the auth user.
// Only callable by the Admin account.
// Deploy: supabase functions deploy admin-delete-tutor

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = corsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Verify caller is authenticated
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user: callerUser }, error: authError } = await adminClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (authError || !callerUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    // Verify caller is an admin
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', callerUser.id)
      .single();

    if (!callerProfile || callerProfile.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Access denied. Admins only.' }), {
        status: 403,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const { tutor_id } = await req.json();
    if (!tutor_id) {
      return new Response(JSON.stringify({ error: 'tutor_id is required' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    // Fetch the tutor to get the linked auth user id
    const { data: tutorRow, error: fetchError } = await adminClient
      .from('tutors')
      .select('id, profile_user_id, email')
      .eq('id', tutor_id)
      .single();

    if (fetchError || !tutorRow) {
      return new Response(JSON.stringify({ error: 'Tutor not found' }), {
        status: 404,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const profileUserId = tutorRow.profile_user_id as string | null;

    // Delete the tutors record
    const { error: deleteError } = await adminClient
      .from('tutors')
      .delete()
      .eq('id', tutor_id);

    if (deleteError) {
      return new Response(JSON.stringify({ error: deleteError.message }), {
        status: 500,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    if (profileUserId) {
      // Reset profile role to 'user' so they can no longer access tutor routes
      await adminClient
        .from('profiles')
        .update({ role: 'student', updated_at: new Date().toISOString() })
        .eq('id', profileUserId);

      // Delete the auth user entirely
      await adminClient.auth.admin.deleteUser(profileUserId);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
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
