import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import {
  confirmEmailLoginCode,
  confirmEmailSignupCode,
  confirmPasswordReset,
  confirmResetCode,
  requestEmailLoginCode,
  requestEmailSignupCode,
  requestPasswordReset,
  type AuthErrorKind,
} from '@/lib/auth';
import { useAlert, type AlertKey } from '@/i18n/useAlert';

const MIN_PASSWORD_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function alertKey(kind: AuthErrorKind): AlertKey {
  if (kind === 'invalidCredentials') return 'invalidCredentials';
  if (kind === 'emailExists') return 'emailExists';
  if (kind === 'invalidCode') return 'authCodeInvalid';
  if (kind === 'codeExpired') return 'authCodeExpired';
  if (kind === 'emailFailed') return 'authEmailSendFailed';
  if (kind === 'resetLinkFailed') return 'resetLinkFailed';
  if (kind === 'accountMissing') return 'forgotPasswordMissing';
  if (kind === 'resetInvalid') return 'resetPasswordInvalid';
  if (kind === 'passwordReused') return 'passwordReused';
  return 'authGenericError';
}

type AuthStep = 'password' | 'code' | 'resetCode' | 'reset';

export function AuthForm() {
  const { t, error, setError } = useAlert();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [step, setStep] = useState<AuthStep>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [info, setInfo] = useState<AlertKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const isSignUp = mode === 'signUp';

  const sendCode = async (targetEmail: string) => {
    if (submitting) return;
    if (!targetEmail || !password) {
      setError('authFieldsRequired');
      return;
    }
    if (!EMAIL_PATTERN.test(targetEmail)) {
      setError('authEmailInvalid');
      return;
    }
    setSubmitting(true);
    setError(null);
    setInfo(null);
    const result = isSignUp
      ? await requestEmailSignupCode(targetEmail, password)
      : await requestEmailLoginCode(targetEmail, password);
    setSubmitting(false);
    if (result.error) {
      setError(alertKey(result.error));
      return;
    }
    setEmail(targetEmail);
    setCode('');
    setStep('code');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (step === 'code') {
      if (!/^\d{6}$/.test(code.trim())) {
        setError('authCodeIncomplete');
        return;
      }
      setSubmitting(true);
      setError(null);
      const result = isSignUp
        ? await confirmEmailSignupCode(email, code.trim())
        : await confirmEmailLoginCode(email, code.trim());
      if (result.error) {
        setError(alertKey(result.error));
        setSubmitting(false);
      }
      return;
    }

    if (step === 'resetCode') {
      if (!/^\d{6}$/.test(resetCode.trim())) {
        setError('authCodeIncomplete');
        return;
      }
      setSubmitting(true);
      setError(null);
      const result = await confirmResetCode(email, resetCode.trim());
      setSubmitting(false);
      if (result.error) {
        setError(alertKey(result.error));
        return;
      }
      setPassword('');
      setStep('reset');
      return;
    }

    if (step === 'reset') {
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError('passwordTooShort');
        return;
      }
      setSubmitting(true);
      setError(null);
      const result = await confirmPasswordReset(email, resetCode.trim(), password);
      setSubmitting(false);
      if (result.error) {
        setError(alertKey(result.error));
        return;
      }
      setResetCode('');
      setPassword('');
      setMode('signIn');
      setStep('password');
      setInfo('resetPasswordSuccess');
      return;
    }

    const emailField = event.currentTarget.querySelector('#auth-email');
    const targetEmail = emailField instanceof HTMLInputElement ? emailField.value.trim() : email.trim();
    if (!targetEmail || !password) {
      setError('authFieldsRequired');
      return;
    }
    if (!EMAIL_PATTERN.test(targetEmail)) {
      setError('authEmailInvalid');
      return;
    }
    if (isSignUp && password.length < MIN_PASSWORD_LENGTH) {
      setError('passwordTooShort');
      return;
    }
    await sendCode(targetEmail);
  };

  const sendResetCode = async () => {
    const targetEmail = email.trim();
    if (!targetEmail) {
      setError('authFieldsRequired');
      return;
    }
    if (!EMAIL_PATTERN.test(targetEmail)) {
      setError('authEmailInvalid');
      return;
    }
    setSendingReset(true);
    setError(null);
    setInfo(null);
    const result = await requestPasswordReset(targetEmail);
    setSendingReset(false);
    if (result.error) {
      setError(alertKey(result.error));
      return;
    }
    setEmail(targetEmail);
    setResetCode('');
    setStep('resetCode');
  };

  return (
    <div>
      <h2 className="text-base font-bold leading-tight text-ink">
        {step === 'reset'
          ? t.resetPasswordTitle
          : step === 'resetCode'
            ? t.authCode
            : isSignUp
              ? t.signUpTitle
              : t.signInTitle}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {step === 'reset'
          ? t.resetPasswordSubtitle
          : step === 'resetCode' || step === 'code'
            ? t.authCodeSent
            : isSignUp
              ? t.signUpSubtitle
              : t.signInSubtitle}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {step === 'password' && (
          <>
            <div>
              <label htmlFor="auth-email" className="field-label">
                {t.email}
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                name="email"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="field-label">
                {t.password}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isSignUp ? t.passwordHint : undefined}
                  className="field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </>
        )}

        {step === 'reset' && (
          <div>
            <label htmlFor="auth-password" className="field-label">
              {t.password}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t.passwordHint}
                className="field pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}
        {step === 'resetCode' && (
          <div>
            <label htmlFor="reset-code" className="field-label">
              {t.authCode}
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={resetCode}
              onChange={(event) => setResetCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              className="field"
            />
            <button
              type="button"
              onClick={() => void sendResetCode()}
              disabled={sendingReset || submitting}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 text-center text-sm font-medium text-accent transition-opacity duration-200 hover:opacity-80 focus:outline-none focus-visible:underline disabled:opacity-60"
            >
              {sendingReset && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {t.authResendCode}
            </button>
          </div>
        )}
        {step === 'code' && (
          <div>
            <label htmlFor="auth-code" className="field-label">
              {t.authCode}
            </label>
            <input
              id="auth-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="field"
            />
            <button
              type="button"
              onClick={() => void sendCode(email.trim())}
              disabled={submitting}
              className="mt-3 w-full text-center text-sm font-medium text-accent transition-opacity duration-200 hover:opacity-80 focus:outline-none focus-visible:underline disabled:opacity-60"
            >
              {t.authResendCode}
            </button>
          </div>
        )}

        {info && (
          <p className="rounded-2xl bg-accent/15 px-4 py-3 text-sm text-accent">{t[info]}</p>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {step === 'reset' ? t.resetPasswordButton : step === 'code' || step === 'resetCode' ? t.authConfirmCode : t.authSendingCode}
            </>
          ) : step === 'code' || step === 'resetCode' ? (
            t.authConfirmCode
          ) : step === 'reset' ? (
            t.resetPasswordButton
          ) : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {isSignUp ? t.signUpButton : t.signInButton}
            </>
          )}
        </button>
      </form>

      {step === 'password' && !isSignUp && (
        <button
          type="button"
          onClick={() => void sendResetCode()}
          disabled={submitting || sendingReset}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 text-center text-sm font-medium text-accent transition-opacity duration-200 hover:opacity-80 focus:outline-none focus-visible:underline disabled:opacity-60"
        >
          {sendingReset && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {t.forgotPassword}
        </button>
      )}

      {step === 'password' && (
        <button
          type="button"
          onClick={() => {
            setMode(isSignUp ? 'signIn' : 'signUp');
            setError(null);
            setInfo(null);
          }}
          className="mt-5 w-full text-center text-sm font-medium text-accent transition-opacity duration-200 hover:opacity-80 focus:outline-none focus-visible:underline"
        >
          {isSignUp ? t.switchToSignIn : t.switchToSignUp}
        </button>
      )}
    </div>
  );
}
