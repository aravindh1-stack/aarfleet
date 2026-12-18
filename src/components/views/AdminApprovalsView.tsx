import React, { useEffect, useState } from 'react';
import {
  decideOnboardingRequestAdmin,
  fetchOnboardingRequestsAdmin,
} from '../../services/supabaseFleetService';
import type {
  AuthUser,
  CompanyOnboardingRequest,
  OnboardingApprovalStatus,
} from '../../types/fleet';

interface AdminApprovalsViewProps {
  currentUser: AuthUser;
  isDark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

function statusPill(status: OnboardingApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'rejected':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
    default:
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
  }
}

export const AdminApprovalsView: React.FC<AdminApprovalsViewProps> = ({
  currentUser,
  isDark,
  onToggleTheme,
  onLogout,
  onShowToast,
}) => {
  const [requests, setRequests] = useState<CompanyOnboardingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OnboardingApprovalStatus>('pending_review');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const list = await fetchOnboardingRequestsAdmin();
      setRequests(list);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to load approvals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleDecide = async (
    id: string,
    decision: 'approved' | 'rejected' | 'info_requested'
  ) => {
    setBusyId(id);
    try {
      const updated = await decideOnboardingRequestAdmin(id, decision, notes[id]);
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
      onShowToast(
        decision === 'approved'
          ? `Approved ${updated.legal_name} & provisioned workspace`
          : `Updated ${updated.legal_name} to ${decision}`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Decision failed.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = requests.filter((r) => filter === 'all' || r.approval_status === filter);

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="h-16 px-gutter-lg lg:px-page-margin border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline font-bold text-sm">
            AF
          </div>
          <div>
            <p className="font-headline font-bold text-title-md leading-tight">
              AarGa Hub · Agency Approvals
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {currentUser.email}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={loadRequests}
            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            {isDark ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 p-gutter-lg lg:p-page-margin max-w-[1200px] w-full mx-auto flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="inline-flex flex-wrap p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(
              [
                ['pending_review', 'Pending Review'],
                ['info_requested', 'Info Requested'],
                ['approved', 'Approved'],
                ['rejected', 'Rejected'],
                ['all', 'All'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                  filter === val
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {filtered.length} request(s)
          </p>
        </div>

        {loading ? (
          <div className="p-gutter-xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md">
            Loading agency onboarding requests...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-gutter-xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No onboarding requests in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-gutter-md">
            {filtered.map((req) => (
              <article
                key={req.id}
                className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-headline text-headline-sm font-bold">
                        {req.legal_name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusPill(
                          req.approval_status
                        )}`}
                      >
                        {req.approval_status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Owner: <strong>{req.owner_name}</strong> · {req.contact_email} ·{' '}
                      {req.contact_phone}
                    </p>
                  </div>
                  <div className="text-right font-body text-body-sm">
                    <p>
                      {req.city}, {req.state_name}
                    </p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      GSTIN: {req.gstin || '—'} · Fleet: {req.fleet_size}
                    </p>
                  </div>
                </div>

                {req.approval_status !== 'approved' && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <input
                      type="text"
                      placeholder="Optional review note (e.g., GSTIN verified or request RC copy)"
                      value={notes[req.id] ?? req.review_note ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      className="flex-1 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
                    />
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecide(req.id, 'approved')}
                        className="h-9 px-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                      >
                        Approve &amp; Provision
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecide(req.id, 'info_requested')}
                        className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecide(req.id, 'rejected')}
                        className="h-9 px-3 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md hover:opacity-90 whitespace-nowrap"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
