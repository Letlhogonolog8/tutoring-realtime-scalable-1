import { Platform } from 'react-native';
import { supabase } from './supabase';
import { registerForPushNotifications } from './notifications';

export async function savePushToken(userId: string) {
  try {
    const token = await registerForPushNotifications();
    
    if (!token) {
      return null;
    }

    const { error } = await supabase
      .from('push_tokens')
      .upsert({
        user_id: userId,
        token,
        device_type: Platform.OS,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'token'
      });

    if (error) {
      console.error('Failed to save push token:', error);
      return null;
    }

    return token;
  } catch (error) {
    console.error('Error saving push token:', error);
    return null;
  }
}

export async function removePushToken(token: string) {
  try {
    const { error } = await supabase
      .from('push_tokens')
      .delete()
      .eq('token', token);

    if (error) {
      console.error('Failed to remove push token:', error);
    }
  } catch (error) {
    console.error('Error removing push token:', error);
  }
}

export async function getNotificationPreferences(userId: string) {
  try {
    const { data, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Failed to get notification preferences:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    return null;
  }
}

export async function updateNotificationPreferences(
  userId: string,
  preferences: {
    booking_confirmations?: boolean;
    booking_reminders?: boolean;
    booking_updates?: boolean;
    promotional_messages?: boolean;
  }
) {
  try {
    const { error } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('Failed to update notification preferences:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    return false;
  }
}
