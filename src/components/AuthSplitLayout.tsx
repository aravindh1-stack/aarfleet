import React from 'react';

interface AuthSplitLayoutProps {
  quote: string;
  attribution: string;
  highlights: string[];
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateRoute: (path: string) => void;
  footerSecurityText?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  quote,
  attribution,
  highlights,
  isDark,
  onToggleTheme,
  onNavigateRoute,
  footerSecurityText = 'Protected by AarFleet Role-Based Authentication',
  maxWidthClass = 'max-w-[440px]',
  children,
}) => {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-2 bg-light-surface-container-lowest dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      {/* Left Showcase Column */}
      <aside className="auth-showcase-surface text-dark-on-surface border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant px-5 py-4 sm:px-8 sm:py-5 lg:px-12 xl:px-14 lg:py-8 flex flex-col justify-between gap-4">
        {/* Top Brand Wordmark */}
        <div className="flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateRoute('/')}
            className="inline-flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-md bg-dark-primary text-dark-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                local_shipping
              </span>
            </span>
            <span className="font-headline text-headline-sm tracking-tight text-dark-on-surface">
              AarFleet
            </span>
          </button>

          {/* Mobile-only utility controls */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateRoute('/')}
              className="px-3 py-1.5 rounded-md border border-dark-outline-variant text-dark-on-surface-variant font-label text-label-md hover:bg-dark-surface-container whitespace-nowrap"
            >
              Home
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-dark-outline-variant text-dark-on-surface-variant hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>

        {/* Center Testimonial & 3 Highlights (desktop full, mobile hidden to keep 1-frame no-scroll) */}
        <div className="hidden lg:block max-w-lg my-auto">
          <blockquote
            className="font-headline text-[24px] leading-[32px] xl:text-[26px] xl:leading-[35px] font-semibold tracking-tight text-dark-on-surface"
            style={{ textWrap: 'balance' }}
          >
            “{quote}”
          </blockquote>
          <p className="mt-3 font-body text-body-md text-dark-on-surface-variant">
            {attribution}
          </p>

          <div className="mt-6 pt-5 border-t border-dark-outline-variant flex flex-col gap-3">
            {highlights.map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <span
                  className="material-symbols-outlined text-[18px] text-dark-on-primary-container shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-md text-dark-on-primary-container">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright */}
        <p className="hidden lg:block font-body text-body-sm text-dark-on-surface-variant shrink-0">
          © 2026 AarFleet. Part of AarGa Hub Transport SaaS.
        </p>
      </aside>

      {/* Right Form Column */}
      <section className="flex flex-col justify-between px-5 py-5 sm:px-8 lg:px-12 xl:px-14 lg:py-6 bg-light-surface-container-lowest dark:bg-dark-background lg:overflow-hidden">
        {/* Top Utility Row (Desktop) */}
        <div className="hidden lg:flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateRoute('/')}
            className="inline-flex items-center gap-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>

        {/* Main Centered Form Content */}
        <div className={`w-full ${maxWidthClass} mx-auto my-auto py-2`}>
          {children}
        </div>

        {/* Bottom Security Note */}
        <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 shrink-0">
          {footerSecurityText}
        </p>
      </section>
    </div>
  );
};
