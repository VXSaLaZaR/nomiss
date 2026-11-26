import { startSubscriptions } from '@/services/revenuecat';
import { supabase } from '@/lib/supabase';

export type AuthErrorKind =
  | 'invalidCredentials'
  | 'emailExists'
  | 'invalidCode'
  | 'codeExpired'
  | 'emailFailed'
  | 'resetLinkFailed'
  | 'accountMissing'
  | 'resetInvalid'
  | 'passwordReused'
  | 'generic';

export interface AuthResult {
  error: AuthErrorKind | null;
}

type EmailLoginAuth = {
  beginEmailLogin?: (args: { email: string; password: string }) => Promise<{
    data: { email: string } | null;
    error: { message: string } | null;
  }>;
  finishEmailLogin?: (args: { email: string; code: string }) => Promise<{
    error: { message: string } | null;
  }>;
  beginEmailSignup?: (args: { email: string; password: string }) => Promise<{
    data: { email: string } | null;
    error: { message: string } | null;
  }>;
  finishEmailSignup?: (args: { email: string; code: string }) => Promise<{
    error: { message: string } | null;
  }>;
  beginPasswordReset?: (args: { email: string }) => Promise<{
    data: { email: string } | null;
    error: { message: string } | null;
  }>;
  verifyPasswordReset?: (args: { email: string; code: string }) => Promise<{
    data: { email: string } | null;
    error: { message: string } | null;
  }>;
  completePasswordReset?: (args: { email: string; code: string; password: string }) => Promise<{
    error: { message: string } | null;
  }>;
  deleteAccount?: (args: { password: string }) => Promise<{ error: { message: string } | null }>;
};

function classifyAuthError(message: string): AuthErrorKind {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'invalidCredentials';
  if (lower.includes('already registered')) return 'emailExists';
  if (message === 'invalid_code') return 'invalidCode';
  if (message === 'code_expired') return 'codeExpired';
  if (message === 'email_failed') return 'emailFailed';
  if (message === 'account_missing') return 'accountMissing';
  if (message === 'reset_invalid') return 'resetInvalid';
  if (message === 'password_reused') return 'passwordReused';
  return 'generic';
}

export async function requestEmailLoginCode(email: string, password: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.beginEmailLogin) return { error: 'generic' };
  const result = await auth.beginEmailLogin({ email, password });
  if (result.error || !result.data?.email) return { error: classifyAuthError(result.error?.message || '') };
  return { error: null };
}

export async function confirmEmailLoginCode(email: string, code: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.finishEmailLogin) return { error: 'generic' };
  const result = await auth.finishEmailLogin({ email, code });
  return { error: result.error ? classifyAuthError(result.error.message) : null };
}

export async function requestEmailSignupCode(email: string, password: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.beginEmailSignup) return { error: 'generic' };
  const result = await auth.beginEmailSignup({ email, password });
  if (result.error || !result.data?.email) return { error: classifyAuthError(result.error?.message || '') };
  return { error: null };
}

export async function confirmEmailSignupCode(email: string, code: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.finishEmailSignup) return { error: 'generic' };
  const result = await auth.finishEmailSignup({ email, code });
  return { error: result.error ? classifyAuthError(result.error.message) : null };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.beginPasswordReset) return { error: 'generic' };
  const result = await auth.beginPasswordReset({ email });
  if (result.error?.message === 'email_failed') return { error: 'resetLinkFailed' };
  if (result.error || !result.data?.email) return { error: classifyAuthError(result.error?.message || '') };
  return { error: null };
}

export async function confirmResetCode(email: string, code: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.verifyPasswordReset) return { error: 'generic' };
  const result = await auth.verifyPasswordReset({ email, code });
  return { error: result.error ? classifyAuthError(result.error.message) : null };
}

export async function confirmPasswordReset(email: string, code: string, password: string): Promise<AuthResult> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.completePasswordReset) return { error: 'generic' };
  const result = await auth.completePasswordReset({ email, code, password });
  return { error: result.error ? classifyAuthError(result.error.message) : null };
}

export async function signOutUser(): Promise<void> {
  await supabase.auth.signOut();
  await startSubscriptions(null);
}

export async function deleteAccount(password: string): Promise<'removed' | 'invalid' | 'denied'> {
  const auth = supabase.auth as EmailLoginAuth;
  if (!auth.deleteAccount) return 'denied';
  const result = await auth.deleteAccount({ password });
  if (result.error?.message === 'not_authenticated') return 'denied';
  if (result.error && classifyAuthError(result.error.message) === 'invalidCredentials') return 'invalid';
  if (result.error) throw new Error(result.error.message);
  await startSubscriptions(null);
  return 'removed';
}
