import * as Linking from 'expo-linking';
import { supabase } from './supabase';

function handleDeepLink({ url }: { url: string }) {
  const { path, queryParams } = Linking.parse(url);

  if (path === 'auth' || path === 'confirm') {
    const { access_token, refresh_token } = queryParams || {};
    if (access_token && refresh_token) {
      supabase.auth.setSession({
        access_token: access_token as string,
        refresh_token: refresh_token as string,
      });
    }
  }
}

export function setupDeepLinking(): () => void {
  const subscription = Linking.addEventListener('url', handleDeepLink);
  return () => subscription.remove();
}

export async function getInitialURL() {
  const url = await Linking.getInitialURL();
  if (url) {
    handleDeepLink({ url });
  }
}
