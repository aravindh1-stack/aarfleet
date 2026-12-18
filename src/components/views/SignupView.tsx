import React, { useState } from 'react';
import { initiateGoogleAuth } from '../../services/fleetService';
import { AuthSplitLayout } from '../AuthSplitLayout';

interface SignupViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
  onSignupSubmit: (payload: {
    companyName: string;
    ownerName: string;
    contact: string;
    password: string;
    gstin: string;
  }) => void;
}

export const SignupView: React.FC<SignupViewProps> = ({
  isDark,
  onToggleTheme,
  onNavigateRoute,
  onSignupSubmit,
}) => {
  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [gstin, setGstin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoNotice(null);
    if (!companyName.trim() || !ownerName.trim() || !contact.trim()) {
      setErrorMsg(
        'Please complete company name, owner full name, and email or phone.'
      );
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    onSignupSubmit({
      companyName: companyName.trim(),
      ownerName: ownerName.trim(),
      contact: contact.trim(),
      password,
      gstin: gstin.trim().toUpperCase(),
    });
  };

  const handleGoogleContinue = () => {
    setErrorMsg(null);
    const res = initiateGoogleAuth();
    if (!res.ok && res.notice) {
      setInfoNotice(res.notice);
    }
  };

  return (
    <AuthSplitLayout
      quote="Within ten minutes of creating our workspace, our vehicles were listed and every driver had a DRV login ready to share on WhatsApp."
      attribution="Senthil Kumar M. · Managing Partner, Kaveri Corridor Carriers"
      highlights={[
        'Dedicated company workspace ID with custom GST invoice prefix',
        'Auto-calculated 12% CGST, SGST, and IGST corridor billing',
        'Instant driver credential generation and mobile trip tracking',
      ]}
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      onNavigateRoute={onNavigateRoute}
      footerSecurityText="Protected by AarFleet Multi-Tenant Workspace Isolation"
      maxWidthClass="max-w-[460px]"
    >
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-headline text-[26px] leading-[32px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Create your workspace
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Provision your transport company portal and enter Office Command.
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

        {infoNotice && (
          <div
            role="status"
            className="px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {infoNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="signup-company"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Company Name
            </label>
            <input
              id="signup-company"
              type="text"
              required
              placeholder="e.g. Kaveri Freight Carriers Pvt. Ltd."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="signup-owner"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Owner Full Name
            </label>
            <input
              id="signup-owner"
              type="text"
              required
              placeholder="Senthil Kumar M."
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="signup-contact"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Email or Phone
            </label>
            <input
              id="signup-contact"
              type="text"
              required
              placeholder="owner@company.in"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1"
            >
              Password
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
                className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 pr-14 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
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
              className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary transition-colors"
            />
          </div>

          <div className="sm:col-span-2 pt-1">
            <button
              type="submit"
              className="w-full h-10 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Create Workspace
            </button>
          </div>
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
          className="w-full h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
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
          Already have a workspace?{' '}
          <button
            type="button"
            onClick={() => onNavigateRoute('/login')}
            className="font-semibold text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 hover:opacity-80"
          >
            Sign In
          </button>
        </p>
      </div>
    </AuthSplitLayout>
  );
};
