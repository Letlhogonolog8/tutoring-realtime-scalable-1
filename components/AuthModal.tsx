import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, IMAGES } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { getUserRole } from '../lib/admin';

type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  loginType?: 'admin' | 'client';
  onAdminSuccess?: () => void;
  onUserSuccess?: () => void;
}

export default function AuthModal({ visible, onClose, loginType = 'client', onAdminSuccess, onUserSuccess }: AuthModalProps) {
  const router = useRouter();
  const { signIn, signInWithUsername, signUp, resetPassword, signOut } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const resetForm = () => {
    setFullName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
  };

  const switchMode = (newMode: AuthMode) => {
    resetForm();
    setMode(newMode);
  };

  const handleSignIn = async () => {
    if (!username.trim()) { setError('Please enter your username'); return; }
    if (!password) { setError('Please enter your password'); return; }
    setLoading(true);
    setError('');
    const { error: authError } = await signInWithUsername(username.trim(), password);

    if (authError) {
      setError(authError.message || 'Invalid email or password');
      setLoading(false);
      return;
    }

    let sessionReady = false;

    for (let i = 0; i < 8; i++) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        sessionReady = true;
        break;
      }
      await wait(250);
    }

    let userRole = 'student';

    if (sessionReady) {
      for (let i = 0; i < 8; i++) {
        userRole = await getUserRole();
        if (userRole !== 'student') break;
        await wait(250);
      }
    }

    let mustChangePassword = false;

    if (sessionReady) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('must_change_password')
          .eq('id', session.user.id)
          .maybeSingle();
        mustChangePassword = profileRow?.must_change_password === true;
      }
    }

    const isAdmin = userRole === 'admin';
    const isTutor = userRole === 'tutor';

    if (loginType === 'admin' && !isAdmin) {
      await signOut();
      setError('Access denied. This login is for administrators only.');
      setLoading(false);
      return;
    }

    resetForm();
    onClose();
    setLoading(false);

    if (mustChangePassword) {
      router.replace('/auth/reset-password');
      return;
    }

    if (isAdmin) {
      if (onAdminSuccess) {
        onAdminSuccess();
      } else {
        router.replace('/admin/dashboard');
      }
      return;
    }

    if (isTutor) {
      router.replace('/tutor/dashboard');
      return;
    }

    onUserSuccess?.();
  };

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleSignUp = async () => {
    if (!fullName.trim()) { setError('Please enter your full name'); return; }
    if (!username.trim()) { setError('Please enter a username'); return; }
    if (username.trim().length < 3) { setError('Username must be at least 3 characters'); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) { setError('Username can only contain letters, numbers and underscores'); return; }
    if (!email.trim()) { setError('Please enter your email'); return; }
    if (!EMAIL_REGEX.test(email.trim())) { setError('Please enter a valid email address'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    setLoading(true);
    setError('');
    const { error: authError } = await signUp(email.trim(), password, fullName.trim(), username.trim());
    if (authError) {
      setError(authError.message || 'Registration failed. Please try again.');
    } else {
      setSuccessMsg('Account created successfully! You are now signed in.');
      setTimeout(() => {
        resetForm();
        onClose();
        onUserSuccess?.();
      }, 1500);
    }
    setLoading(false);
  };

  const handleResetPassword = async () => {
    if (!email.trim()) { setError('Please enter your email'); return; }
    if (!EMAIL_REGEX.test(email.trim())) { setError('Please enter a valid email address'); return; }
    setLoading(true);
    setError('');
    const { error: authError } = await resetPassword(email.trim());
    if (authError) {
      setError(authError.message || 'Failed to send reset email');
    } else {
      setSuccessMsg('Password reset link sent! Check your email inbox.');
    }
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    setMode('signin');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Logo & Title */}
            <View style={styles.logoSection}>
              <Image source={{ uri: IMAGES.logo }} style={styles.logo} resizeMode="contain" />
              <Text style={styles.brandName}>Kindleah InvePro</Text>
              <Text style={styles.modeTitle}>
                {mode === 'signin' && (loginType === 'admin' ? 'Admin Login' : 'Welcome Back')}
                {mode === 'signup' && 'Create Account'}
                {mode === 'reset' && 'Reset Password'}
              </Text>
              <Text style={styles.modeSubtitle}>
                {mode === 'signin' && (loginType === 'admin'
                  ? 'Restricted to authorized administrators only'
                  : 'Sign in to access your bookings and profile')}
                {mode === 'signup' && 'Student accounts only. Tutors receive login credentials from the Admin.'}
                {mode === 'reset' && 'Enter your email to receive a reset link'}
              </Text>
            </View>

            {/* Error / Success */}
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            ) : null}

            {/* Sign In Form */}
            {mode === 'signin' && (
              <View style={styles.form}>
                <Text style={styles.label}>Username or Email</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="at-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="username or email@example.com"
                    placeholderTextColor={COLORS.mediumGray}
                    value={username}
                    onChangeText={(t) => { setUsername(t); setError(''); }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                  />
                </View>

                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor={COLORS.mediumGray}
                    value={password}
                    onChangeText={(t) => { setPassword(t); setError(''); }}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={COLORS.mediumGray}
                    />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => switchMode('reset')} style={styles.forgotBtn}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleSignIn}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                  ) : (
                    <>
                      <Ionicons name="log-in-outline" size={20} color={COLORS.white} />
                      <Text style={styles.primaryBtnText}>Sign In</Text>
                    </>
                  )}
                </TouchableOpacity>

                {loginType !== 'admin' && (
                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Don't have an account?</Text>
                    <TouchableOpacity onPress={() => switchMode('signup')}>
                      <Text style={styles.switchLink}> Sign Up</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Sign Up Form */}
            {mode === 'signup' && (
              <View style={styles.form}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="person-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your full name"
                    placeholderTextColor={COLORS.mediumGray}
                    value={fullName}
                    onChangeText={(t) => { setFullName(t); setError(''); }}
                  />
                </View>

                <Text style={styles.label}>Username</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="at-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="choose_a_username"
                    placeholderTextColor={COLORS.mediumGray}
                    value={username}
                    onChangeText={(t) => { setUsername(t); setError(''); }}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="mail-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="your@email.com"
                    placeholderTextColor={COLORS.mediumGray}
                    value={email}
                    onChangeText={(t) => { setEmail(t); setError(''); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="Min. 6 characters"
                    placeholderTextColor={COLORS.mediumGray}
                    value={password}
                    onChangeText={(t) => { setPassword(t); setError(''); }}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={COLORS.mediumGray}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>Confirm Password</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter password"
                    placeholderTextColor={COLORS.mediumGray}
                    value={confirmPassword}
                    onChangeText={(t) => { setConfirmPassword(t); setError(''); }}
                    secureTextEntry={!showPassword}
                  />
                </View>

                {/* Password strength indicator */}
                {password.length > 0 && (
                  <View style={styles.strengthRow}>
                    <View style={[styles.strengthBar, password.length >= 2 && styles.strengthWeak]} />
                    <View style={[styles.strengthBar, password.length >= 4 && styles.strengthMedium]} />
                    <View style={[styles.strengthBar, password.length >= 6 && styles.strengthStrong]} />
                    <View style={[styles.strengthBar, password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password) && styles.strengthVeryStrong]} />
                    <Text style={styles.strengthLabel}>
                      {password.length < 4 ? 'Weak' : password.length < 6 ? 'Fair' : password.length < 8 ? 'Good' : 'Strong'}
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleSignUp}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                  ) : (
                    <>
                      <Ionicons name="person-add-outline" size={20} color={COLORS.white} />
                      <Text style={styles.primaryBtnText}>Create Account</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchText}>Already have an account?</Text>
                  <TouchableOpacity onPress={() => switchMode('signin')}>
                    <Text style={styles.switchLink}> Sign In</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Reset Password Form */}
            {mode === 'reset' && (
              <View style={styles.form}>
                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="mail-outline" size={18} color={COLORS.mediumGray} />
                  <TextInput
                    style={styles.input}
                    placeholder="your@email.com"
                    placeholderTextColor={COLORS.mediumGray}
                    value={email}
                    onChangeText={(t) => { setEmail(t); setError(''); setSuccessMsg(''); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleResetPassword}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                  ) : (
                    <>
                      <Ionicons name="mail-outline" size={20} color={COLORS.white} />
                      <Text style={styles.primaryBtnText}>Send Reset Link</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchText}>Remember your password?</Text>
                  <TouchableOpacity onPress={() => switchMode('signin')}>
                    <Text style={styles.switchLink}> Sign In</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '92%',
    paddingHorizontal: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: SPACING.md,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.offWhite,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.offWhite,
    marginBottom: SPACING.sm,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  modeTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  modeSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
    paddingHorizontal: SPACING.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.error + '30',
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
    flex: 1,
    fontWeight: '500',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.success + '30',
  },
  successText: {
    fontSize: 13,
    color: COLORS.success,
    flex: 1,
    fontWeight: '500',
  },
  form: {},
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
    marginTop: SPACING.md,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    gap: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    marginBottom: 4,
  },
  forgotText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.lg,
    gap: 8,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  switchText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  switchLink: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '700',
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  strengthBar: {
    height: 4,
    flex: 1,
    borderRadius: 2,
    backgroundColor: COLORS.lightGray,
  },
  strengthWeak: { backgroundColor: COLORS.error },
  strengthMedium: { backgroundColor: COLORS.warning },
  strengthStrong: { backgroundColor: COLORS.success },
  strengthVeryStrong: { backgroundColor: '#059669' },
  strengthLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginLeft: 6,
  },
});


