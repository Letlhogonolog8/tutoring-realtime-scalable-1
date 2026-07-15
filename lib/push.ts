import { supabase } from './supabase';

async function invokePushFunction(
  target: 'admins' | 'user',
  title: string,
  body: string,
  data?: Record<string, any>,
  userId?: string
): Promise<void> {
  try {
    await supabase.functions.invoke('send-push-notification', {
      body: { target, userId, title, body, data },
    });
  } catch {
    // best-effort — silent fail
  }
}

export async function notifyAdmins(
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  await invokePushFunction('admins', title, body, data);
}

export async function notifyUser(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  await invokePushFunction('user', title, body, data, userId);
}

// Kept for backward-compatibility — use notifyAdmins / notifyUser above in all new code.
export async function sendExpoPush(
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  await notifyAdmins(title, body, data);
}
