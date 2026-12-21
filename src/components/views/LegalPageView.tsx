import React from 'react';
import { BrandLogo } from '../BrandLogo';

interface LegalPageViewProps {
  page: 'privacy' | 'terms';
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
}

export const LegalPageView: React.FC<LegalPageViewProps> = ({
  page,
  isDark,
  onToggleTheme,
  onNavigateRoute,
}) => {
  const isPrivacy = page === 'privacy';
  const lastUpdated = 'December 21, 2026';

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      {/* Header */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-low/85 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateRoute('/');
          }}
          className="flex items-center gap-gutter-sm font-headline text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0"
        >
          <BrandLogo className="h-8 w-auto object-contain" />
          <span>AarFleet</span>
        </a>

        <nav className="flex items-center gap-gutter-md font-label text-label-md">
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateRoute('/privacy');
            }}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isPrivacy
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onNavigateRoute('/terms');
            }}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              !isPrivacy
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Terms of Service
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              onNavigateRoute('/login');
            }}
            className="hidden sm:inline-flex px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap"
          >
            Sign In
          </a>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl py-12">
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 p-6 sm:p-10 shadow-sm space-y-8">
          <header className="border-b border-light-outline-variant dark:border-dark-outline-variant pb-6 space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-label-sm font-label bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
              AarGa Hub · Legal
            </span>
            <h1 className="font-headline text-display-sm text-light-on-surface dark:text-dark-on-surface">
              {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Effective Date: {lastUpdated} · Applies to <strong>AarFleet</strong> (
              <a
                href="https://aarfleet.aarga.org/"
                className="underline hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                https://aarfleet.aarga.org/
              </a>
              )
            </p>
          </header>

          {isPrivacy ? (
            <div className="space-y-6 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  1. Introduction
                </h2>
                <p>
                  AarFleet (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), operated by{' '}
                  <strong>AarGa Hub</strong>, is a multi-tenant Transport Management SaaS platform
                  used by logistics and transport agencies to manage vehicles, drivers, bookings,
                  trip tracking, fuel logs, attendance, and GST billing. This Privacy Policy explains
                  how we collect, use, store, and protect your personal and business information when
                  you visit{' '}
                  <a href="https://aarfleet.aarga.org/" className="underline">
                    https://aarfleet.aarga.org/
                  </a>{' '}
                  or use AarFleet services, including signing in with Google OAuth.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  2. Information We Collect
                </h2>
                <ul className="list-disc pl-6 space-y-1.5">
                  <li>
                    <strong>Google Account Information (via Google Sign-In):</strong> When you
                    choose &ldquo;Continue with Google&rdquo;, we request only basic profile scopes
                    (<code>openid</code>, <code>email</code>, <code>profile</code>) to receive your
                    name, email address, and profile picture URL. We do{' '}
                    <strong>not</strong> access your Gmail messages, Google Drive files, contacts,
                    calendar, or any sensitive/restricted Google API scopes.
                  </li>
                  <li>
                    <strong>Agency &amp; Account Information:</strong> Agency legal name, trade
                    name, owner name, phone number, email address, city, state, optional GSTIN,
                    fleet size, and role assignment (owner/admin, dispatcher, accountant, or driver).
                  </li>
                  <li>
                    <strong>Operational Fleet Data:</strong> Vehicle registration numbers and
                    compliance expiry dates (RC, FC, permit, insurance), driver license details and
                    attendance records, customer booking details, odometer readings, fuel fill logs,
                    and GST invoice ledgers entered by authorized users within their isolated agency
                    workspace.
                  </li>
                  <li>
                    <strong>Technical &amp; Security Data:</strong> Basic authentication session
                    tokens, timestamps, and audit log events (e.g., workspace approval, suspension,
                    or login activity) required to maintain security and prevent unauthorized access.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  3. How We Use Your Information
                </h2>
                <ul className="list-disc pl-6 space-y-1.5">
                  <li>
                    To authenticate your identity securely via email/password or Google Sign-In and
                    route you to your authorized workspace role.
                  </li>
                  <li>
                    To verify new transport agency onboarding requests and provision isolated
                    multi-tenant workspaces.
                  </li>
                  <li>
                    To provide core AarFleet functionality including dispatch tracking, driver
                    attendance, fuel and mileage analytics, compliance alerts, and GST invoice
                    generation.
                  </li>
                  <li>
                    To send transactional service notifications (such as account verification or
                    onboarding updates) and respond to support requests.
                  </li>
                  <li>
                    We do <strong>not</strong> sell, rent, trade, or share your personal data or
                    Google user data with third-party advertisers or data brokers.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  4. Google API Services User Data Policy (Limited Use)
                </h2>
                <p>
                  AarFleet&rsquo;s use and transfer of information received from Google APIs to any
                  other app will adhere to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements. Specifically, Google profile data is
                  used solely to create, authenticate, and display your AarFleet user profile and is
                  never used for advertising, profiling, or training AI models.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  5. Data Storage, Isolation &amp; Security
                </h2>
                <p>
                  AarFleet stores data securely using <strong>Supabase</strong> (PostgreSQL and
                  Supabase Auth) with encrypted HTTPS/TLS transit and encryption at rest. Every
                  transport agency workspace is strictly isolated using database{' '}
                  <strong>Row-Level Security (RLS)</strong> policies scoped to the agency&rsquo;s
                  unique <code>company_id</code>. Transactional emails are delivered through{' '}
                  <strong>Resend</strong>. Access to administrative operations is restricted to
                  authorized server-side services.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  6. Data Retention &amp; Deletion
                </h2>
                <p>
                  We retain your account and agency operational data for as long as your AarFleet
                  workspace remains active or as required to comply with legal and accounting
                  obligations. You may revoke AarFleet&rsquo;s access to your Google Account at any
                  time via your{' '}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Google Account Permissions
                  </a>{' '}
                  page. To request export or permanent deletion of your account and workspace data,
                  email us at{' '}
                  <a href="mailto:aargahub@gmail.com" className="underline font-semibold">
                    aargahub@gmail.com
                  </a>
                  . We will process deletion requests within 30 days.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  7. Your Rights &amp; Contact Information
                </h2>
                <p>
                  You have the right to access, correct, update, or request deletion of your
                  personal data stored in AarFleet. If you have any questions about this Privacy
                  Policy or our data practices, please contact:
                </p>
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container/60 dark:bg-dark-surface-container/60 p-4 text-body-sm">
                  <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    AarGa Hub — AarFleet Privacy Team
                  </p>
                  <p>
                    Email:{' '}
                    <a href="mailto:aargahub@gmail.com" className="underline">
                      aargahub@gmail.com
                    </a>
                  </p>
                  <p>
                    Website:{' '}
                    <a href="https://aarfleet.aarga.org/" className="underline">
                      https://aarfleet.aarga.org/
                    </a>
                  </p>
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-6 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  1. Acceptance of Terms
                </h2>
                <p>
                  By accessing or using <strong>AarFleet</strong> (
                  <a href="https://aarfleet.aarga.org/" className="underline">
                    https://aarfleet.aarga.org/
                  </a>
                  ), operated by <strong>AarGa Hub</strong>, you agree to be bound by these Terms of
                  Service and our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateRoute('/privacy');
                    }}
                    className="underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  2. Accounts &amp; Agency Verification
                </h2>
                <p>
                  Public registration is limited to authorized transport agency owners. All new
                  agency workspaces undergo review and approval by AarGa Hub before dashboard access
                  is enabled. Agency owners are responsible for managing staff and driver accounts
                  created within their workspace and maintaining credential confidentiality.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  3. Acceptable Use &amp; Data Ownership
                </h2>
                <p>
                  Each agency retains ownership of the operational records, bookings, vehicle logs,
                  and invoices it enters into AarFleet. You agree not to misuse the platform,
                  attempt to access another agency&rsquo;s tenant data, or disrupt service
                  availability. AarGa Hub reserves the right to suspend workspaces that violate
                  these terms.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  4. Service Availability &amp; Liability
                </h2>
                <p>
                  We strive to maintain reliable availability of AarFleet, though occasional
                  maintenance or updates may cause brief interruptions. AarGa Hub is not liable for
                  indirect business losses resulting from user-entered data errors, missed document
                  renewals, or third-party service outages.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  5. Contact
                </h2>
                <p>
                  For questions regarding these Terms of Service, contact{' '}
                  <a href="mailto:aargahub@gmail.com" className="underline font-semibold">
                    aargahub@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-low/80 px-gutter-lg lg:px-gutter-xl py-gutter-lg">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>© 2026 AarFleet · Part of AarGa Hub</span>
          <div className="flex items-center gap-gutter-lg">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('/');
              }}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Home
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('/privacy');
              }}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('/terms');
              }}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Terms of Service
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
