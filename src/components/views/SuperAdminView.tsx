import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../BrandLogo';
import { formatINR } from '../../data/initialData';
import {
  addTenantAuditNote,
  decideOnboardingRequestAdmin,
  fetchOnboardingRequestsAdmin,
  fetchPlatformAuditLogs,
  fetchSuperAdminDashboard,
  fetchSuperAdminTenants,
  fetchTenantSnapshot,
  updateTenantPlanTier,
  updateTenantStatus,
} from '../../services/supabaseFleetService';
import type {
  AuthUser,
  CompanyOnboardingRequest,
  OnboardingApprovalStatus,
  PlatformAuditLog,
  SuperAdminDashboardKpis,
  SuperAdminRoute,
  SuperAdminTenantItem,
  SuperAdminTenantSnapshot,
} from '../../types/fleet';

interface SuperAdminViewProps {
  route: SuperAdminRoute;
  tenantDetailId?: string;
  currentUser: AuthUser;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateSuperAdmin: (path: string) => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

function approvalBadge(status: OnboardingApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'rejected':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
    default:
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
  }
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  route,
  tenantDetailId,
  currentUser,
  isDark,
  onToggleTheme,
  onNavigateSuperAdmin,
  onLogout,
  onShowToast,
}) => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<SuperAdminDashboardKpis>({
    totalAgencies: 0,
    pendingApprovals: 0,
    activeVehicles: 0,
    totalDrivers: 0,
    bookingsThisMonth: 0,
    suspendedTenants: 0,
  });
  const [recentPending, setRecentPending] = useState<CompanyOnboardingRequest[]>([]);
  const [requests, setRequests] = useState<CompanyOnboardingRequest[]>([]);
  const [approvalFilter, setApprovalFilter] = useState<'all' | OnboardingApprovalStatus>(
    'pending_review'
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [tenants, setTenants] = useState<SuperAdminTenantItem[]>([]);
  const [snapshot, setSnapshot] = useState<SuperAdminTenantSnapshot | null>(null);
  const [auditNoteText, setAuditNoteText] = useState('');
  const [auditLogs, setAuditLogs] = useState<PlatformAuditLog[]>([]);

  const loadCurrentSection = async () => {
    setLoading(true);
    try {
      if (tenantDetailId) {
        const snap = await fetchTenantSnapshot(tenantDetailId);
        setSnapshot(snap);
      } else if (route === '/super-admin/dashboard') {
        const data = await fetchSuperAdminDashboard();
        setKpis(data.kpis);
        setRecentPending(data.recentPending);
      } else if (route === '/super-admin/approvals') {
        const list = await fetchOnboardingRequestsAdmin();
        setRequests(list);
      } else if (route === '/super-admin/tenants') {
        const list = await fetchSuperAdminTenants();
        setTenants(list);
      } else if (route === '/super-admin/audit') {
        const logs = await fetchPlatformAuditLogs();
        setAuditLogs(logs);
      }
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to load Super Admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentSection();
  }, [route, tenantDetailId]);

  const handleDecide = async (
    id: string,
    decision: 'approved' | 'rejected' | 'info_requested'
  ) => {
    setBusyId(id);
    try {
      const updated = await decideOnboardingRequestAdmin(id, decision, notes[id]);
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setRecentPending((prev) => prev.filter((r) => r.id !== id));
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

  const handlePlanChange = async (
    companyId: string,
    planTier: 'starter' | 'growth' | 'enterprise'
  ) => {
    setBusyId(companyId);
    try {
      await updateTenantPlanTier(companyId, planTier);
      setTenants((prev) =>
        prev.map((t) => (t.id === companyId ? { ...t, plan_tier: planTier } : t))
      );
      onShowToast(`Plan tier updated to ${planTier}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to update plan tier.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTenantStatus = async (tenant: SuperAdminTenantItem) => {
    const nextStatus = tenant.status === 'active' ? 'suspended' : 'active';
    setBusyId(tenant.id);
    try {
      await updateTenantStatus(tenant.id, nextStatus);
      setTenants((prev) =>
        prev.map((t) => (t.id === tenant.id ? { ...t, status: nextStatus } : t))
      );
      onShowToast(
        nextStatus === 'suspended'
          ? `Suspended ${tenant.name}`
          : `Activated ${tenant.name}`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAuditNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantDetailId || !auditNoteText.trim()) return;
    setBusyId(tenantDetailId);
    try {
      await addTenantAuditNote(tenantDetailId, auditNoteText.trim());
      setAuditNoteText('');
      const snap = await fetchTenantSnapshot(tenantDetailId);
      setSnapshot(snap);
      onShowToast('Audit note recorded');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to save audit note.');
    } finally {
      setBusyId(null);
    }
  };

  const navItems: Array<{ path: SuperAdminRoute; label: string }> = [
    { path: '/super-admin/dashboard', label: 'Command KPIs' },
    { path: '/super-admin/approvals', label: 'Approvals Queue' },
    { path: '/super-admin/tenants', label: 'Tenants Directory' },
    { path: '/super-admin/audit', label: 'Platform Audit' },
  ];

  const filteredApprovals = requests.filter(
    (r) => approvalFilter === 'all' || r.approval_status === approvalFilter
  );

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="h-16 px-gutter-lg lg:px-page-margin border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md bg-light-surface-container-lowest/70 dark:bg-dark-surface-container/70 backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-8 w-auto object-contain" />
          <div>
            <p className="font-headline font-bold text-title-md leading-tight">
              AarGa Hub · Super Admin Command
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {currentUser.email} · Platform Operator
            </p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {navItems.map((item) => {
            const active = !tenantDetailId && route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigateSuperAdmin(item.path)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={loadCurrentSection}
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

      <main className="flex-1 p-gutter-lg lg:p-page-margin max-w-[1360px] w-full mx-auto flex flex-col gap-gutter-lg">
        {/* Mobile Nav */}
        <div className="flex md:hidden flex-wrap gap-1.5">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigateSuperAdmin(item.path)}
              className={`px-3 py-1.5 rounded-md font-label text-label-sm border ${
                !tenantDetailId && route === item.path
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-gutter-xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md">
            Loading AarGa Hub command data...
          </div>
        ) : tenantDetailId && snapshot ? (
          /* ==================== TENANT SNAPSHOT (/super-admin/tenants/[companyId]) ==================== */
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <button
                  type="button"
                  onClick={() => onNavigateSuperAdmin('/super-admin/tenants')}
                  className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline mb-1"
                >
                  ← Back to Tenants Directory
                </button>
                <h1 className="font-headline text-headline-md font-bold">
                  {snapshot.company.name}
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {snapshot.company.address || 'Hub TBD'} · GSTIN:{' '}
                  {snapshot.company.gstin || '—'} · Plan: {snapshot.company.plan_tier} ·
                  Status: {snapshot.company.status}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
              <article className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
                <h2 className="font-headline text-headline-sm font-bold mb-gutter-md">
                  Recent Trips (Read-Only Snapshot)
                </h2>
                {snapshot.recentTrips.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No trips dispatched yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-body text-body-sm">
                      <thead>
                        <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <th className="py-2 pr-3">Code</th>
                          <th className="py-2 pr-3">Consignee</th>
                          <th className="py-2 pr-3">Route</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Freight</th>
                        </tr>
                      </thead>
                      <tbody>
                        {snapshot.recentTrips.map((t) => (
                          <tr
                            key={t.id}
                            className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50"
                          >
                            <td className="py-2 pr-3 font-mono text-mono-sm">
                              {t.booking_code}
                            </td>
                            <td className="py-2 pr-3">{t.customer_name}</td>
                            <td className="py-2 pr-3">
                              {t.origin} → {t.destination}
                            </td>
                            <td className="py-2 pr-3">{t.dispatch_status}</td>
                            <td className="py-2 tabular-nums">
                              {formatINR(Number(t.freight_amount || 0))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>

              <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm font-bold">
                  Expiry Alerts &amp; Drivers
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {snapshot.drivers.length} driver(s) · {snapshot.expiryAlerts.length}{' '}
                  expiry alert(s)
                </p>
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                  {snapshot.drivers.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between text-body-sm border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-1.5"
                    >
                      <span>
                        {d.full_name}{' '}
                        <span className="font-mono text-mono-sm opacity-75">
                          ({d.username})
                        </span>
                      </span>
                      <span className="font-label text-label-sm">
                        {d.account_status}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm font-bold">
                Super Admin Audit Notes
              </h2>
              <form onSubmit={handleSaveAuditNote} className="flex gap-gutter-sm">
                <input
                  type="text"
                  placeholder="Add troubleshooting or compliance audit note..."
                  value={auditNoteText}
                  onChange={(e) => setAuditNoteText(e.target.value)}
                  className="flex-1 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-body text-body-sm"
                />
                <button
                  type="submit"
                  disabled={busyId === tenantDetailId}
                  className="h-10 px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Save Note
                </button>
              </form>
              <div className="flex flex-col gap-2">
                {snapshot.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-sm flex justify-between gap-4"
                  >
                    <span>
                      <strong>{log.action}</strong>:{' '}
                      {String(log.details?.note || JSON.stringify(log.details))}
                    </span>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>
        ) : route === '/super-admin/dashboard' ? (
          /* ==================== DASHBOARD (/super-admin/dashboard) ==================== */
          <div className="flex flex-col gap-gutter-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
              {[
                { label: 'Total Agencies', value: kpis.totalAgencies },
                { label: 'Pending Approvals', value: kpis.pendingApprovals },
                { label: 'Active Vehicles', value: kpis.activeVehicles },
                { label: 'Total Drivers', value: kpis.totalDrivers },
                { label: 'Bookings This Month', value: kpis.bookingsThisMonth },
                { label: 'Suspended Tenants', value: kpis.suspendedTenants },
              ].map((card) => (
                <article
                  key={card.label}
                  className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-sm"
                >
                  <p className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {card.label}
                  </p>
                  <p className="font-display text-display-lg tabular-nums">
                    {card.value}
                  </p>
                </article>
              ))}
            </div>

            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm font-bold">
                  Pending Agency Verifications
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateSuperAdmin('/super-admin/approvals')}
                  className="font-label text-label-md underline underline-offset-4"
                >
                  Open Full Queue →
                </button>
              </div>
              {recentPending.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  All agency onboarding requests are caught up.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {recentPending.map((req) => (
                    <div
                      key={req.id}
                      className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md"
                    >
                      <div>
                        <p className="font-title text-title-sm">{req.legal_name}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {req.owner_name} · {req.city}, {req.state_name} · Fleet:{' '}
                          {req.fleet_size}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecide(req.id, 'approved')}
                        className="h-9 px-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                      >
                        Approve &amp; Provision
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        ) : route === '/super-admin/approvals' ? (
          /* ==================== APPROVALS (/super-admin/approvals) ==================== */
          <div className="flex flex-col gap-gutter-lg">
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
                    onClick={() => setApprovalFilter(val)}
                    className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                      approvalFilter === val
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {filteredApprovals.length} request(s)
              </p>
            </div>

            {filteredApprovals.length === 0 ? (
              <div className="p-gutter-xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No onboarding requests in this category.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-gutter-md">
                {filteredApprovals.map((req) => (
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
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${approvalBadge(
                              req.approval_status
                            )}`}
                          >
                            {req.approval_status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                          Owner: <strong>{req.owner_name}</strong> · {req.contact_email}{' '}
                          · {req.contact_phone}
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
                            className="h-9 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md whitespace-nowrap"
                          >
                            Request Info
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleDecide(req.id, 'rejected')}
                            className="h-9 px-3 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md whitespace-nowrap"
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
          </div>
        ) : route === '/super-admin/tenants' ? (
          /* ==================== TENANTS DIRECTORY (/super-admin/tenants) ==================== */
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
            <h2 className="font-headline text-headline-sm font-bold mb-gutter-md">
              Approved Transport Agencies ({tenants.length})
            </h2>
            {tenants.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No approved agencies yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-body-sm">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="py-2 pr-3">Agency</th>
                      <th className="py-2 pr-3">Vehicles / Drivers</th>
                      <th className="py-2 pr-3">Bookings / Invoices</th>
                      <th className="py-2 pr-3">Plan Tier</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenants.map((t) => (
                      <tr
                        key={t.id}
                        className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50"
                      >
                        <td className="py-3 pr-3">
                          <p className="font-title text-title-sm">{t.name}</p>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {t.gstin || 'No GSTIN'} · {t.address || '—'}
                          </p>
                        </td>
                        <td className="py-3 pr-3 tabular-nums">
                          {t.vehiclesCount} veh · {t.driversCount} drv
                        </td>
                        <td className="py-3 pr-3 tabular-nums">
                          {t.bookingsCount} bkg · {t.invoicesCount} inv
                        </td>
                        <td className="py-3 pr-3">
                          <select
                            value={t.plan_tier}
                            disabled={busyId === t.id}
                            onChange={(e) =>
                              handlePlanChange(
                                t.id,
                                e.target.value as 'starter' | 'growth' | 'enterprise'
                              )
                            }
                            className="h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2 font-label text-label-sm"
                          >
                            <option value="starter">Starter</option>
                            <option value="growth">Growth</option>
                            <option value="enterprise">Enterprise</option>
                          </select>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                              t.status === 'active'
                                ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                                : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateSuperAdmin(`/super-admin/tenants/${t.id}`)
                            }
                            className="h-8 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleToggleTenantStatus(t)}
                            className="h-8 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                          >
                            {t.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        ) : (
          /* ==================== PLATFORM AUDIT (/super-admin/audit) ==================== */
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm font-bold">
              Platform Activity &amp; Audit Log
            </h2>
            {auditLogs.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No platform actions recorded yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-2 text-body-sm"
                  >
                    <div>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container mr-2">
                        {log.action}
                      </span>
                      <strong>{log.target_label || log.target_id || 'Platform'}</strong>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant ml-2">
                        by {log.actor_email}
                      </span>
                    </div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        )}
      </main>
    </div>
  );
};
