import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  initiateGoogleOAuth,
  signInWithIdentifier,
} from '../../services/supabaseFleetService';
import type { AuthContext, FleetAppState } from '../../types/fleet';
import { AuthSplitLayout } from '../AuthSplitLayout';

interface LoginGatewayViewProps {
  state: FleetAppState;
  driverOnly?: boolean;
  initialError?: string | null;
  showRegisterCta?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
  onLoginSuccess: (ctx: AuthContext) => void;
}

export const LoginGatewayView: React.FC<LoginGatewayViewProps> = ({
  state,
  driverOnly = false,
  initialError = null,
  showRegisterCta = false,
  isDark,
  onToggleTheme,
  onNavigateRoute,
  onLoginSuccess,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);

  useEffect(() => {
    if (initialError) {
      setErrorMsg(initialError);
    }
  }, [initialError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoNotice(null);
    setIsSubmitting(true);
    try {
      const ctx = await signInWithIdentifier(identifier, password, driverOnly);
      onLoginSuccess(ctx);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setErrorMsg(null);
    try {
      await initiateGoogleOAuth('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google OAuth failed.');
    }
  };

  return (
    <AuthSplitLayout
      quote="We replaced three WhatsApp groups and paper trip sheets with one dispatch board — cutting our Tamil Nadu corridor delays by 38%."
      attribution={`Karthik Subramanian · Operations Lead, ${state.company.name}`}
      highlights={[
        'Single RBAC login routing Office staff and Drivers automatically',
        'Real-time RC, FC, Permit compliance alerts and GST invoice ledgers',
        'Auto-generated DRV driver logins shareable directly via WhatsApp',
      ]}
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      onNavigateRoute={onNavigateRoute}
      footerSecurityText="Protected by AarFleet Role-Based Access Control"
      maxWidthClass="max-w-[420px]"
    >
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Welcome back
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Sign in to {state.company.name} — routes automatically by role.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm flex items-start gap-2"
          >
            <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <div className="flex flex-col gap-1.5">
              <span>{errorMsg}</span>
              {showRegisterCta && !driverOnly && (
                <button
                  type="button"
                  onClick={() => onNavigateRoute('/signup')}
                  className="self-start font-label text-label-md underline underline-offset-4 hover:opacity-80"
                >
                  Register your Transport Agency →
                </button>
              )}
            </div>
          </div>
        )}

        {infoNotice && (
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {infoNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label
              htmlFor="auth-identifier"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5"
            >
              Email, Phone, or Username
            </label>
            <input
              id="auth-identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@company.in or DRV-TN09-001"
              className="w-full h-11 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="auth-password"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Password
              </label>
              <button
                type="button"
                onClick={async () => {
                  setErrorMsg(null);
                  setInfoNotice(null);
                  const email = identifier.trim();
                  if (!email.includes('@')) {
                    setInfoNotice(
                      'Drivers: contact your Agency Admin to reset your DRV password. Office Owners: enter your work email above, then click Forgot?.'
                    );
                    return;
                  }
                  if (!supabase) {
                    setErrorMsg('Auth service is unavailable.');
                    return;
                  }
                  try {
                    const { error } = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${window.location.origin}/login`,
                    });
                    if (error) {
                      setErrorMsg(error.message);
                    } else {
                      setInfoNotice(
                        `Password reset link sent to ${email}. Check your inbox (and spam folder).`
                      );
                    }
                  } catch (err) {
                    setErrorMsg(
                      err instanceof Error ? err.message : 'Failed to send reset link.'
                    );
                  }
                }}
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 hover:opacity-80"
              >
                Forgot?
              </button>
            </div>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3.5 pr-14 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none py-0.5">
            <input
              type="checkbox"
              checked={keepSignedIn}
              onChange={(e) => setKeepSignedIn(e.target.checked)}
              className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Keep me signed in
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            or continue with
          </span>
          <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          onClick={handleGoogleContinue}
          className="w-full h-11 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.77 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L2.18 7.07C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.87c-.98.66-2.23 1.06-3.58 1.06-2.86 0-5.29-1.93-6.16-4.53L2.18 16.93C3.99 20.53 7.7 23 12 23z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          New to AarFleet?{' '}
          <button
            type="button"
            onClick={() => onNavigateRoute('/signup')}
            className="font-semibold text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 hover:opacity-80"
          >
            Create a workspace
          </button>
        </p>
      </div>
    </AuthSplitLayout>
  );
};
