import React from 'react';
import { BrandLogo } from '../BrandLogo';
import type { CompanyOnboardingRequest } from '../../types/fleet';

interface PendingApprovalViewProps {
  request: CompanyOnboardingRequest;
  isDark: boolean;
  onToggleTheme: () => void;
  onRefreshStatus: () => void;
  onLogout: () => void;
}

export const PendingApprovalView: React.FC<PendingApprovalViewProps> = ({
  request,
  isDark,
  onToggleTheme,
  onRefreshStatus,
  onLogout,
}) => {
  const isRejected = request.approval_status === 'rejected';
  const isInfoRequested = request.approval_status === 'info_requested';

  const statusLabel = isRejected
    ? 'Application Rejected'
    : isInfoRequested
      ? 'Additional Info Requested'
      : 'Under Verification';

  const statusBadgeClass = isRejected
    ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
    : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="h-16 px-gutter-lg lg:px-page-margin border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="h-8 w-auto object-contain" />
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            {isDark ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-lg">
        <article className="w-full max-w-[600px] rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${statusBadgeClass}`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {isRejected ? 'cancel' : 'verified_user'}
                </span>
                {statusLabel}
              </span>
              <h1 className="font-headline text-headline-md font-bold mt-gutter-sm">
                {isRejected
                  ? 'Agency onboarding was not approved'
                  : 'Your transport agency is under AarGa Hub review'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                {isRejected
                  ? 'Please review the note below or contact AarGa Hub support for assistance.'
                  : 'Dashboard access unlocks automatically as soon as AarGa Hub verifies your agency details.'}
              </p>
            </div>
          </div>

          {request.review_note && (
            <div className="p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Reviewer Note
              </p>
              <p className="font-body text-body-md mt-1">{request.review_note}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Legal / Trade Name
              </p>
              <p className="font-title text-title-sm mt-0.5">
                {request.legal_name}
                {request.trade_name && request.trade_name !== request.legal_name
                  ? ` (${request.trade_name})`
                  : ''}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Owner
              </p>
              <p className="font-title text-title-sm mt-0.5">{request.owner_name}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Hub Location
              </p>
              <p className="font-body text-body-md mt-0.5">
                {request.city}, {request.state_name}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Declared Fleet Size
              </p>
              <p className="font-body text-body-md tabular-nums mt-0.5">
                {request.fleet_size} Vehicles
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Contact
              </p>
              <p className="font-body text-body-sm mt-0.5">
                {request.contact_email} · {request.contact_phone}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                GSTIN
              </p>
              <p className="font-mono text-mono-sm mt-0.5">
                {request.gstin || 'Not provided'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Support:{' '}
              <a
                href="mailto:support@aarga.org"
                className="underline underline-offset-4 text-light-on-surface dark:text-dark-on-surface"
              >
                support@aarga.org
              </a>
            </p>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onRefreshStatus}
                className="h-10 px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-opacity"
              >
                Check Status
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="h-10 px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
};
