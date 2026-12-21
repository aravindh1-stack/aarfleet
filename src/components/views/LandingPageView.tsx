import React from 'react';
import { BrandLogo } from '../BrandLogo';
import type { AuthUser } from '../../types/fleet';

interface LandingPageViewProps {
  currentUser: AuthUser | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
  onLogout: () => void;
}

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  currentUser,
  isDark,
  onToggleTheme,
  onNavigateRoute,
  onLogout,
}) => {
  const workspacePath =
    currentUser?.role === 'driver' ? '/driver/home' : '/office/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-low/85 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateRoute('/');
          }}
          className="font-headline text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 flex items-center gap-gutter-sm"
        >
          <BrandLogo className="h-8 w-auto object-contain" />
        </a>

        <nav
          aria-label="Landing Navigation"
          className="hidden md:flex items-center gap-6 font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          <a
            href="#features"
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          {currentUser ? (
            <button
              type="button"
              onClick={onLogout}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateRoute('/login')}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => onNavigateRoute(workspacePath)}
              className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Open Workspace
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateRoute('/login')}
              className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-xl py-12 lg:py-16 flex flex-col gap-16">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-gutter-lg">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              AarGa Hub · Enterprise Transport Management
            </p>
            <h1
              className="font-display text-[36px] leading-[42px] lg:text-[52px] lg:leading-[58px] tracking-[-0.02em] font-bold text-light-on-surface dark:text-dark-on-surface"
              style={{ textWrap: 'balance' }}
            >
              Fleet dispatch, GST billing, and driver operations in one workspace.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
              Built for Indian freight operators and multi-corridor transport teams. Manage leads, dispatch vehicles, issue GST invoices, and connect drivers on mobile without spreadsheet sprawl.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={() =>
                  onNavigateRoute(currentUser ? workspacePath : '/login')
                }
                className="px-gutter-xl py-gutter-md rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {currentUser ? 'Go to Workspace' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigateRoute(currentUser ? workspacePath : '/signup')
                }
                className="px-gutter-xl py-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
              >
                Start Free / Sign Up
              </button>
            </div>
          </div>

          {/* Glassy Bento Preview Cards */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <article className="rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Fleet
                </span>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                  87.5% Online
                </span>
              </div>
              <div>
                <p className="font-display text-display-lg tabular-nums">42 / 48</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                  RC, FC &amp; National Permit alerts tracked
                </p>
              </div>
            </article>

            <article className="rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest text-light-inverse-on-surface dark:text-dark-on-surface border border-light-inverse-surface dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md opacity-85">
                  Monthly Freight &amp; GST
                </span>
                <span className="material-symbols-outlined text-[20px] opacity-85" aria-hidden="true">
                  payments
                </span>
              </div>
              <div>
                <p className="font-display text-display-lg tabular-nums">₹18,45,200</p>
                <p className="font-body text-body-sm opacity-80 mt-gutter-xs">
                  CGST/SGST &amp; IGST ledger ready
                </p>
              </div>
            </article>

            <article className="sm:col-span-2 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <p className="font-title text-title-md">Live Corridor Dispatch</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Synced between Office Command &amp; Mobile Driver Portal
                  </p>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                  On Time
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm">
                <div>
                  <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Vehicle
                  </span>
                  <span className="font-mono text-mono-sm">TN 09 CK 4821</span>
                </div>
                <div>
                  <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Corridor
                  </span>
                  <span className="font-title">Chennai → Coimbatore</span>
                </div>
                <div>
                  <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Driver Shift
                  </span>
                  <span className="tabular-nums">Murugan K. · 16:40 IST</span>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section id="features" className="flex flex-col gap-gutter-lg">
          <div className="max-w-2xl">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
              Everything required to run commercial transport operations
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Purpose-built office dispatch modules paired with a focused mobile portal for drivers on the road.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-gutter-lg">
            <article className="lg:col-span-3 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  01. Office Dispatch &amp; Fleet Control
                </h3>
                <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  local_shipping
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Monitor live corridor trips, assign HMV drivers, and catch expiring Fitness Certificates, National Permits, and insurance before vehicles get grounded.
              </p>
            </article>

            <article className="lg:col-span-3 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  02. Lead-to-Booking Engine
                </h3>
                <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  add_road
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Track freight inquiries from Meta Ads, WhatsApp, and Google Forms across stages and convert quoted accounts straight into dispatched trip orders.
              </p>
            </article>

            <article className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  03. GST Billing &amp; Fuel Logs
                </h3>
                <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  receipt_long
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Auto-calculate 12% GTA CGST/SGST or IGST invoices, flag low-mileage diesel fills, and export TallyPrime or Zoho Books ledgers.
              </p>
            </article>

            <article className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  04. Mobile Driver Portal
                </h3>
                <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  smartphone
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Drivers check in, advance trip milestones, upload odometer and diesel receipts, and view personal batta allowances from any phone.
              </p>
            </article>

            <article className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  05. Multi-Tenant Security
                </h3>
                <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Isolated company workspaces with role-based access for Admins, Dispatchers, Accountants, and instant driver login suspension.
              </p>
            </article>
          </div>
        </section>

        {/* How It Works 3-Step Flow */}
        <section
          id="how-it-works"
          className="rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl lg:p-8 flex flex-col gap-gutter-xl"
        >
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
                How It Works
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                Go from company onboarding to live fleet tracking in three structured steps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateRoute('/signup')}
              className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              Create Company Workspace
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                01
              </span>
              <h3 className="font-title text-title-lg">Create Company Workspace</h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sign up with your transport company name, owner details, and optional GSTIN to provision an isolated workspace.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                02
              </span>
              <h3 className="font-title text-title-lg">
                Add Vehicles &amp; Auto-Generate Driver Logins
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Register fleet units and onboard drivers to generate DRV credentials you can copy or share directly on WhatsApp.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                03
              </span>
              <h3 className="font-title text-title-lg">
                Track Trips &amp; GST Bills Live
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Dispatch corridors from Office Command while drivers punch attendance, odometer logs, and fuel bills from mobile.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-low/80 px-gutter-lg lg:px-gutter-xl py-gutter-xl">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <BrandLogo className="h-7 w-auto object-contain" />
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Part of AarGa Hub · Multi-Tenant Transport SaaS
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg font-label text-label-md">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('/privacy');
              }}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('/terms');
              }}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Terms of Service
            </a>
            <button
              type="button"
              onClick={() => onNavigateRoute('/login')}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateRoute('/signup')}
              className="text-light-on-surface dark:text-dark-on-surface font-semibold"
            >
              Sign Up
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
