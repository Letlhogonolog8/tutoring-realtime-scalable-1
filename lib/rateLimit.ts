import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const RATE_LIMIT_KEY = '@rate_limit_';

// Server-side check (authoritative) — falls back to client-side if unavailable
export async function checkRateLimit(key: string, cooldownSeconds: number = 60): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('check_and_set_rate_limit', {
      p_key: key,
      p_max_requests: 3,
      p_window_seconds: cooldownSeconds,
    });
    if (error) throw error;
    return data as boolean;
  } catch {
    // Fallback: client-side guard when server is unreachable
    try {
      const lastSubmit = await AsyncStorage.getItem(RATE_LIMIT_KEY + key);
      if (!lastSubmit) return true;
      const elapsed = Date.now() - parseInt(lastSubmit, 10);
      return elapsed >= cooldownSeconds * 1000;
    } catch {
      return true;
    }
  }
}

// Called after a successful submission to record the timestamp locally
// (server already records inside check_and_set_rate_limit)
export async function setRateLimit(key: string) {
  try {
    await AsyncStorage.setItem(RATE_LIMIT_KEY + key, Date.now().toString());
  } catch (e) {
    console.error('Failed to set local rate limit', e);
  }
}

export async function getRemainingCooldown(key: string, cooldownSeconds: number = 60): Promise<number> {
  try {
    const lastSubmit = await AsyncStorage.getItem(RATE_LIMIT_KEY + key);
    if (!lastSubmit) return 0;
    const elapsed = Date.now() - parseInt(lastSubmit, 10);
    const remaining = cooldownSeconds * 1000 - elapsed;
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  } catch {
    return 0;
  }
}
