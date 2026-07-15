import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { setupDeepLinking, getInitialURL } from './deepLinking';
import { savePushToken } from './pushTokens';
import { trackEvent, identifyUser, AnalyticsEvents } from './analytics';
import { setSentryUser, clearSentryUser } from './sentry';

interface UserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: 'student' | 'admin' | 'tutor';
  username: string | null;
  must_change_password: boolean | null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  pendingPasswordRecovery: boolean;
  signUp: (email: string, password: string, fullName: string, username: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithUsername: (username: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updatePassword: (newPassword: string) => Promise<{ error: any }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error: any }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null as User | null,
  profile: null,
  session: null,
  loading: true,
  pendingPasswordRecovery: false,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signInWithUsername: async () => ({ error: null }),
  signOut: async () => {},
  resetPassword: async () => ({ error: null }),
  updatePassword: async () => ({ error: null }),
  updateProfile: async () => ({ error: null }),
  refreshProfile: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingPasswordRecovery, setPendingPasswordRecovery] = useState(false);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (data && !error) {
        setProfile(data as UserProfile);
      }
    } catch (err) {
      // Profile might not exist yet
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, fetchProfile]);

  useEffect(() => {
    const removeLinkingListener = setupDeepLinking();
    getInitialURL();

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        fetchProfile(currentSession.user.id);
        savePushToken(currentSession.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (event === 'PASSWORD_RECOVERY') {
          setPendingPasswordRecovery(true);
        } else if (event === 'USER_UPDATED') {
          setPendingPasswordRecovery(false);
        }
        if (newSession?.user) {
          await fetchProfile(newSession.user.id);
          await savePushToken(newSession.user.id);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    return () => {
      removeLinkingListener();
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signUp = async (email: string, password: string, fullName: string, username: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, username: username.trim().toLowerCase(), role: 'student' },
      },
    });
    if (!error && data.user) {
      await new Promise(resolve => setTimeout(resolve, 800));
      await fetchProfile(data.user.id);
      trackEvent(AnalyticsEvents.SIGN_UP_COMPLETED, { method: 'email' });
      identifyUser(data.user.id, { email, full_name: fullName });
      setSentryUser(data.user.id, email);
    }
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error && data.user) {
      await new Promise(resolve => setTimeout(resolve, 500));
      await fetchProfile(data.user.id);
      trackEvent(AnalyticsEvents.SIGN_IN_COMPLETED, { method: 'email' });
      identifyUser(data.user.id, { email });
      setSentryUser(data.user.id, email);
    }
    return { error };
  };

  const signInWithUsername = async (usernameOrEmail: string, password: string) => {
    const input = usernameOrEmail.trim();
    if (input.includes('@')) {
      return signIn(input, password);
    }
    const { data: emailData, error: rpcError } = await supabase.rpc('get_email_by_username', {
      p_username: input.toLowerCase(),
    });
    if (rpcError || !emailData) {
      return { error: { message: 'Username not found. Try signing in with your email address.' } };
    }
    return signIn(emailData, password);
  };

  const signOut = async () => {
    trackEvent(AnalyticsEvents.SIGN_OUT);
    clearSentryUser();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'tutoring-realtime-scalable-1://auth/reset-password',
    });
    return { error };
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) {
      setPendingPasswordRecovery(false);
    }
    return { error };
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { error: { message: 'Not authenticated' } };
    const { error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (!error) {
      setProfile((prev) => prev ? { ...prev, ...updates } : null);
    }
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        pendingPasswordRecovery,
        signUp,
        signIn,
        signInWithUsername,
        signOut,
        resetPassword,
        updatePassword,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
