import React, { useEffect, useState } from 'react';
import { initiateGoogleOAuth } from '../../services/supabaseFleetService';
import { AuthSplitLayout } from '../AuthSplitLayout';

interface SignupViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
  prefillGoogleUser?: { email: string; fullName: string } | null;
  onSignupSubmit: (payload: {
    legalName: string;
    tradeName: string;
    ownerName: string;
    email: string;
    phone: string;
    city: string;
    stateName: string;
    gstin: string;
    fleetSize: number;
    password: string;
  }) => Promise<void>;
}

const SIGNUP_DRAFT_KEY = 'aarfleet_signup_draft_v1';

export const SignupView: React.FC<SignupViewProps> = ({
  isDark,
  onToggleTheme,
  onNavigateRoute,
  prefillGoogleUser,
  onSignupSubmit,
}) => {
  const [legalName, setLegalName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [ownerName, setOwnerName] = useState(prefillGoogleUser?.fullName || '');
  const [email, setEmail] = useState(prefillGoogleUser?.email || '');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [gstin, setGstin] = useState('');
  const [fleetSize, setFleetSize] = useState('5');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SIGNUP_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.legalName) setLegalName(draft.legalName);
        if (draft.tradeName) setTradeName(draft.tradeName);
        if (draft.ownerName && !prefillGoogleUser?.fullName) setOwnerName(draft.ownerName);
        if (draft.phone) setPhone(draft.phone);
        if (draft.city) setCity(draft.city);
        if (draft.stateName) setStateName(draft.stateName);
        if (draft.gstin) setGstin(draft.gstin);
        if (draft.fleetSize) setFleetSize(draft.fleetSize);
        sessionStorage.removeItem(SIGNUP_DRAFT_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (prefillGoogleUser?.email) setEmail(prefillGoogleUser.email);
    if (prefillGoogleUser?.fullName) setOwnerName(prefillGoogleUser.fullName);
  }, [prefillGoogleUser]);

  const isGoogleLinked = Boolean(prefillGoogleUser?.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!legalName.trim() || !ownerName.trim() || !email.trim() || !phone.trim() || !city.trim()) {
      setErrorMsg(
        'Please complete agency legal name, owner name, work email, phone, and city.'
      );
      return;
    }

    if (!isGoogleLinked && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSignupSubmit({
        legalName: legalName.trim(),
        tradeName: tradeName.trim() || legalName.trim(),
        ownerName: ownerName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        city: city.trim(),
        stateName: stateName.trim() || 'Tamil Nadu',
        gstin: gstin.trim().toUpperCase(),
        fleetSize: Math.max(1, Number(fleetSize) || 1),
        password,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit onboarding application.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setErrorMsg(null);
    try {
      sessionStorage.setItem(
        SIGNUP_DRAFT_KEY,
        JSON.stringify({
          legalName,
          tradeName,
          ownerName,
          phone,
          city,
          stateName,
          gstin,
          fleetSize,
        })
      );
    } catch {
      // Ignore storage errors
    }
    try {
      await initiateGoogleOAuth('signup');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google OAuth failed.');
    }
  };

  return (
    <AuthSplitLayout
      quote="AarGa Hub verified our fleet within minutes — our dispatchers and drivers were live with zero paper trip sheets."
      attribution="Senthil Kumar M. · Managing Partner, Kaveri Corridor Carriers"
      highlights={[
        'Agency Owner verification gate before workspace provisioning',
        'Dedicated company workspace ID with custom GST invoice prefix',
        'Staff & Driver accounts are provisioned securely by your Owner/Admin',
      ]}
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      onNavigateRoute={onNavigateRoute}
      footerSecurityText="Owner-Only Agency Onboarding · Verified by AarGa Hub"
      maxWidthClass="max-w-[500px]"
    >
      <div className="flex flex-col gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
            Agency Owners Only · Staff &amp; Drivers use Login
          </span>
          <h1 className="font-headline text-[24px] leading-[30px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Register your Transport Agency
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Submit your agency details for AarGa Hub verification.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="px-3 py-2 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm flex items-start gap-2"
          >
            <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <span>{errorMsg}</span>
          </div>
        )}

        {!isGoogleLinked && (
          <>
            <button
              type="button"
              onClick={handleGoogleContinue}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
            >
              <span>Continue with Google (Fastest)</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                or register with email &amp; password
              </span>
              <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
            </div>
          </>
        )}

        {isGoogleLinked && (
          <div className="px-3 py-2 rounded-md bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-body text-body-sm">
            Google account linked ({email}). Complete your agency details below and submit.
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="signup-legal"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Agency Legal Name *
            </label>
            <input
              id="signup-legal"
              type="text"
              required
              placeholder="Kaveri Freight Carriers Pvt. Ltd."
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-trade"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Trade Name
            </label>
            <input
              id="signup-trade"
              type="text"
              placeholder="Kaveri Logistics"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-owner"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Owner Full Name *
            </label>
            <input
              id="signup-owner"
              type="text"
              required
              placeholder="Senthil Kumar M."
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-phone"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Owner Phone *
            </label>
            <input
              id="signup-phone"
              type="tel"
              required
              placeholder="+91 98400 11220"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Work Email *
            </label>
            <input
              id="signup-email"
              type="email"
              required
              readOnly={isGoogleLinked}
              placeholder="owner@company.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          {!isGoogleLinked && (
            <div>
              <label
                htmlFor="signup-password"
                className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
              >
                Password *
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Min. 6 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 pr-14 font-body text-body-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="signup-city"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Hub City *
            </label>
            <input
              id="signup-city"
              type="text"
              required
              placeholder="Chennai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-state"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              State *
            </label>
            <input
              id="signup-state"
              type="text"
              required
              placeholder="Tamil Nadu"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-gstin"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              GSTIN (Optional)
            </label>
            <input
              id="signup-gstin"
              type="text"
              placeholder="33AAACA8821K1Z4"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-mono text-mono-sm"
            />
          </div>

          <div>
            <label
              htmlFor="signup-fleet"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Fleet Size
            </label>
            <input
              id="signup-fleet"
              type="number"
              min={1}
              value={fleetSize}
              onChange={(e) => setFleetSize(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm tabular-nums"
            />
          </div>

          <div className="sm:col-span-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
            >
              {isSubmitting ? 'Submitting Application...' : 'Submit for Verification'}
            </button>
          </div>
        </form>

        <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigateRoute('/login')}
            className="font-semibold text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 hover:opacity-80"
          >
            Sign in
          </button>
        </p>
      </div>
    </AuthSplitLayout>
  );
};
