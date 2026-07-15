import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  (Constants.expoConfig?.extra?.supabaseUrl as string | undefined) ||
  '';

const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  (Constants.expoConfig?.extra?.supabaseAnonKey as string | undefined) ||
  '';

if (!supabaseUrl || !supabaseKey) {
  const msg =
    '[Supabase] EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY must be set. ' +
    'Create a .env file from .env.example and fill in your Supabase project credentials.';
  if (__DEV__) {
    console.warn(msg);
  } else {
    throw new Error(msg);
  }
}

if (supabaseUrl && !supabaseUrl.startsWith('https://')) {
  const urlMsg = '[Supabase] URL must start with https://';
  if (__DEV__) {
    console.warn(urlMsg);
  } else {
    throw new Error(urlMsg);
  }
}

const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseKey || 'placeholder', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export { supabase };
