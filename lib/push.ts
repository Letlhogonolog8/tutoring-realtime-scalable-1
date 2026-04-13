import { supabase } from './supabase';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: 'default' | null;
  badge?: number;
  channelId?: string;
}

export async function sendExpoPush(
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  const valid = tokens.filter((t) => t.startsWith('ExponentPushToken['));
  if (!valid.length) return;

  const messages: ExpoPushMessage[] = valid.map((token) => ({
    to: token,
    title,
    body,
    data: data ?? {},
    sound: 'default',
    channelId: 'default',
  }));

  try {
    await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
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
  try {
    const { data: tokens, error } = await supabase.rpc('get_admin_push_tokens');
    if (!error && tokens && tokens.length > 0) {
      await sendExpoPush(tokens as string[], title, body, data);
    }
  } catch {
    // best-effort
  }
}

export async function notifyUser(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  try {
    const { data: tokens, error } = await supabase.rpc(
      'get_user_push_tokens_for_admin',
      { p_user_id: userId }
    );
    if (!error && tokens && tokens.length > 0) {
      await sendExpoPush(tokens as string[], title, body, data);
    }
  } catch {
    // best-effort
  }
}
