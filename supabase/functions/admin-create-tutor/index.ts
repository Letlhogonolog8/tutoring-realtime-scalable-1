// Edge Function: admin-create-tutor
// Creates a Supabase Auth user for a tutor, sets profile role to 'tutor',
// inserts/updates the tutors table, and returns a temporary password for
// the Admin to share manually. The tutor must change it on first login.
// Deploy: supabase functions deploy admin-create-tutor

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

interface CreateTutorPayload {
  full_name: string;
  email: string;
  phone?: string | null;
  bio?: string | null;
  specializations?: string[];
  qualifications?: string | null;
  experience_years?: number;
  hourly_rate?: number | null;
}

async function findAuthUserByEmail(adminClient: any, email: string) {
  let page = 1;
  const perPage = 1000;

  while (page <= 10) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw error;
    }

    const found = data?.users?.find((user: any) => user.email?.toLowerCase() === email.toLowerCase());
    if (found) {
      return found;
    }

    if (!data?.users || data.users.length < perPage) {
      return null;
    }

    page += 1;
  }

  return null;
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
    const { data: callerProfile, error: profileError } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', callerUser.id)
      .single();

    if (profileError || !callerProfile || callerProfile.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Access denied. Admins only.' }), {
        status: 403,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const payload: CreateTutorPayload = await req.json();
    const {
      full_name,
      email,
      phone = null,
      bio = null,
      specializations = [],
      qualifications = null,
      experience_years = 0,
      hourly_rate = null,
    } = payload;

    if (!full_name?.trim() || !email?.trim()) {
      return new Response(JSON.stringify({ error: 'full_name and email are required' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let authUserId: string | null = null;
    let createdNewAuthUser = false;
    const temporaryPassword = `Tutor@${crypto.randomUUID().replace(/\D/g, '').slice(0, 6).padEnd(6, '7')}`;

    const existingTutorByEmail = await adminClient
      .from('tutors')
      .select('id, profile_user_id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existingTutorByEmail.data?.profile_user_id) {
      authUserId = existingTutorByEmail.data.profile_user_id;
    }

    if (!authUserId) {
      const existingAuthUser = await findAuthUserByEmail(adminClient, normalizedEmail);

      if (existingAuthUser) {
        const { data: existingProfile } = await adminClient
          .from('profiles')
          .select('role')
          .eq('id', existingAuthUser.id)
          .maybeSingle();

        if (existingProfile?.role && existingProfile.role !== 'tutor') {
          return new Response(
            JSON.stringify({
              error: `This email is already registered as a ${existingProfile.role}. Use a different email for the tutor account.`,
            }),
            {
              status: 409,
              headers: { ...headers, 'Content-Type': 'application/json' },
            }
          );
        }

        authUserId = existingAuthUser.id;
      }
    }

    if (!authUserId) {
      // Create the Auth user
      const { data: newAuthUser, error: createError } = await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: {
          full_name: full_name.trim(),
          role: 'tutor',
          must_change_password: true,
        },
      });

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400,
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }

      authUserId = newAuthUser.user!.id;
      createdNewAuthUser = true;
    }

    await adminClient.auth.admin.updateUserById(authUserId, {
      email: normalizedEmail,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        full_name: full_name.trim(),
        role: 'tutor',
        must_change_password: true,
      },
    });

    // Upsert profile with role = 'tutor'
    // The profile trigger may already have run; update it to ensure role is correct
    const username = normalizedEmail.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
    await adminClient.from('profiles').upsert({
      id: authUserId,
      full_name: full_name.trim(),
      email: normalizedEmail,
      username: username + '_' + authUserId.slice(0, 4),
      role: 'tutor',
      must_change_password: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' });

    // Insert or update the tutor profile row.
    const { data: tutorRow, error: tutorError } = await adminClient
      .from('tutors')
      .upsert({
        full_name: full_name.trim(),
        email: normalizedEmail,
        phone,
        bio,
        specializations,
        qualifications,
        experience_years,
        hourly_rate,
        is_active: true,
        profile_user_id: authUserId,
        created_by: callerUser.id,
      }, { onConflict: 'email' })
      .select()
      .single();

    if (tutorError) {
      if (createdNewAuthUser) {
        await adminClient.auth.admin.deleteUser(authUserId);
      }
      return new Response(JSON.stringify({ error: tutorError.message }), {
        status: 500,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ tutor: tutorRow, temporary_password: temporaryPassword }), {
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
