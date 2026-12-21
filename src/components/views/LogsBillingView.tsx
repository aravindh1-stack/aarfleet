import React, { useState } from 'react';
import { formatINR, formatKm } from '../../data/initialData';
import type {
  DutyLog,
  FuelLog,
  GstInvoice,
  InvoiceStatus,
  LogsTab,
} from '../../types/fleet';

interface LogsBillingViewProps {
  activeTab: LogsTab;
  dutyLogs: DutyLog[];
  fuelLogs: FuelLog[];
  invoices: GstInvoice[];
  minMileageThreshold: number;
  onNavigateOffice: (path: string) => void;
  onOpenFuelEntry: () => void;
  onOpenOdometerModal: (vehicleReg?: string) => void;
  onOpenInvoicePreview: (invoiceId: string) => void;
  onPrintInvoicePdf?: (invoice: GstInvoice) => void;
}

function invoiceStatusBadge(status: InvoiceStatus): string {
  switch (status) {
    case 'Paid':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'Pending':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Overdue':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
}

export const LogsBillingView: React.FC<LogsBillingViewProps> = ({
  activeTab,
  dutyLogs,
  fuelLogs,
  invoices,
  minMileageThreshold,
  onNavigateOffice,
  onOpenFuelEntry,
  onOpenOdometerModal,
  onOpenInvoicePreview,
  onPrintInvoicePdf,
}) => {
  const [invoiceFilter, setInvoiceFilter] = useState<
    'All' | 'Paid' | 'Partial' | 'Pending' | 'Overdue'
  >('All');
  const [invoiceGstFilter, setInvoiceGstFilter] = useState<'all' | 'intra' | 'inter'>('all');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceViewMode, setInvoiceViewMode] = useState<'list' | 'grid'>('list');

  const tabClass = (active: boolean) =>
    `px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  const getDisplayStatus = (inv: GstInvoice): 'Paid' | 'Partial' | 'Pending' | 'Overdue' => {
    const paid = inv.paidAmount || 0;
    if (inv.status === 'Paid') return 'Paid';
    if (paid > 0 && paid < inv.total) return 'Partial';
    return inv.status;
  };

  const filteredInvoices = invoices.filter((inv) => {
    const displayStatus = getDisplayStatus(inv);
    if (invoiceFilter !== 'All' && displayStatus !== invoiceFilter) return false;
    if (invoiceGstFilter !== 'all' && inv.gstType !== invoiceGstFilter) return false;
    const q = invoiceSearch.trim().toLowerCase();
    if (q) {
      const hit =
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customer.toLowerCase().includes(q) ||
        (inv.gstin || '').toLowerCase().includes(q) ||
        (inv.issuedDate || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const totalDistanceKm = dutyLogs.reduce(
    (sum, d) => sum + Math.max(0, d.endKm - d.startKm),
    0
  );
  const totalFuelLiters = fuelLogs.reduce((sum, f) => sum + (f.liters || 0), 0);
  const totalFuelCost = fuelLogs.reduce((sum, f) => sum + (f.fuelCost || 0), 0);
  const avgMileage =
    fuelLogs.length > 0
      ? fuelLogs.reduce((sum, f) => sum + (f.efficiencyKmPerL || 0), 0) /
        fuelLogs.length
      : 0;
  const costPerKm = totalDistanceKm > 0 ? totalFuelCost / totalDistanceKm : 0;

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'duty'}
            onClick={() => onNavigateOffice('/office/logs/duty')}
            className={tabClass(activeTab === 'duty')}
          >
            Duty &amp; Odometer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fuel'}
            onClick={() => onNavigateOffice('/office/logs/fuel')}
            className={tabClass(activeTab === 'fuel')}
          >
            Fuel &amp; Mileage
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'billing'}
            onClick={() => onNavigateOffice('/office/billing')}
            className={tabClass(activeTab === 'billing')}
          >
            Billing &amp; Invoices
          </button>
        </div>

        {activeTab !== 'billing' && (
          <span className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              visibility
            </span>
            Synced from Driver App · Read-Only
          </span>
        )}
      </div>

      {/* Expense & Efficiency Overview (for Duty & Fuel tabs) */}
      {(activeTab === 'duty' || activeTab === 'fuel') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Odometer Distance
            </p>
            <p className="font-headline text-headline-md tabular-nums mt-1">
              {formatKm(totalDistanceKm)}
            </p>
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {dutyLogs.length} duty log(s)
            </p>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Fuel Filled
            </p>
            <p className="font-headline text-headline-md tabular-nums mt-1">
              {totalFuelLiters.toLocaleString('en-IN')} L
            </p>
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {fuelLogs.length} diesel fill(s)
            </p>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Fuel Expense
            </p>
            <p className="font-headline text-headline-md tabular-nums mt-1">
              {formatINR(totalFuelCost)}
            </p>
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 tabular-nums">
              {costPerKm > 0 ? `₹${costPerKm.toFixed(2)} / km` : 'No distance logged'}
            </p>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Avg. Fleet Mileage
            </p>
            <p
              className={`font-headline text-headline-md tabular-nums mt-1 ${
                avgMileage === 0
                  ? ''
                  : avgMileage >= minMileageThreshold
                    ? 'text-light-success dark:text-dark-success'
                    : 'text-light-error dark:text-dark-error'
              }`}
            >
              {avgMileage.toFixed(2)} km/L
            </p>
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Target ≥ {minMileageThreshold.toFixed(1)} km/L
            </p>
          </article>
        </div>
      )}

      {/* Tab 1: Duty & Odometer (/office/logs/duty) */}
      {activeTab === 'duty' && (
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <h2 className="font-headline text-headline-sm mb-gutter-lg">
            Duty &amp; Odometer Logs
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Vehicle
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Start KM
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    End KM
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Distance
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Duty Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {dutyLogs.map((log) => {
                  const isCompleted = log.status === 'Completed';
                  return (
                    <tr key={log.id}>
                      <td className="py-gutter-md pr-gutter-md">
                        <span className="font-mono text-mono-sm block whitespace-nowrap">
                          {log.vehicleReg}
                        </span>
                        {log.loggedAt && (
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {log.loggedAt}
                          </span>
                        )}
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {formatKm(log.startKm)}
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {formatKm(log.endKm)}
                      </td>
                      <td className="py-gutter-md tabular-nums font-title whitespace-nowrap pr-gutter-md">
                        {formatKm(Math.max(0, log.endKm - log.startKm))}
                      </td>
                      <td className="py-gutter-md text-right">
                        <span
                          className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                            isCompleted
                              ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                              : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {/* Tab 2: Fuel & Mileage (/office/logs/fuel) */}
      {activeTab === 'fuel' && (
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <h2 className="font-headline text-headline-sm mb-gutter-lg">
            Fuel &amp; Mileage Efficiency
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Vehicle
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Liters
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Fuel Cost
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Efficiency
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Alert
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {fuelLogs.map((log) => {
                  const isOptimal = log.efficiencyKmPerL >= minMileageThreshold;
                  return (
                    <tr key={log.id}>
                      <td className="py-gutter-md pr-gutter-md">
                        <span className="font-mono text-mono-sm block">
                          {log.vehicleReg}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {log.loggedAt}
                        </span>
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {log.liters} L
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {formatINR(log.fuelCost)}
                      </td>
                      <td className="py-gutter-md tabular-nums font-title whitespace-nowrap pr-gutter-md">
                        {log.efficiencyKmPerL.toFixed(2)} km/L
                      </td>
                      <td className="py-gutter-md text-right">
                        <span
                          className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                            isOptimal
                              ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                              : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                          }`}
                        >
                          {isOptimal ? 'Optimal' : 'Low Mileage'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {/* Tab 3: Billing & Invoices (/office/billing) */}
      {activeTab === 'billing' && (
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <header className="flex flex-col gap-gutter-md mb-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-sm">
                  GST Billing &amp; Invoices ({filteredInvoices.length})
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  CGST/SGST (Intra-state) and IGST (Inter-state) ledger
                </p>
              </div>

              {/* List / Grid View Toggle */}
              <div className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setInvoiceViewMode('list')}
                  aria-label="List view"
                  className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm ${
                    invoiceViewMode === 'list'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    view_list
                  </span>
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceViewMode('grid')}
                  aria-label="Grid view"
                  className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm ${
                    invoiceViewMode === 'grid'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    grid_view
                  </span>
                  Grid
                </button>
              </div>
            </div>

            {/* Search Bar + Filters */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-gutter-sm">
              <div className="relative flex-1">
                <span
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="Search by Invoice #, Customer, GSTIN, or Date..."
                  className="w-full h-10 pl-9 pr-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-gutter-xs">
                <div className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  {(['All', 'Paid', 'Partial', 'Pending', 'Overdue'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInvoiceFilter(st)}
                      className={`px-gutter-sm py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                        invoiceFilter === st
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filter by GST type"
                  value={invoiceGstFilter}
                  onChange={(e) =>
                    setInvoiceGstFilter(e.target.value as 'all' | 'intra' | 'inter')
                  }
                  className="h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 font-label text-label-sm"
                >
                  <option value="all">All Tax Modes</option>
                  <option value="intra">CGST + SGST</option>
                  <option value="inter">IGST Only</option>
                </select>
              </div>
            </div>
          </header>

          {filteredInvoices.length === 0 ? (
            <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No invoices match your search or selected filters.
              </p>
              {(invoiceSearch || invoiceFilter !== 'All' || invoiceGstFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceSearch('');
                    setInvoiceFilter('All');
                    setInvoiceGstFilter('all');
                  }}
                  className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : invoiceViewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
              {filteredInvoices.map((inv) => {
                const paid = inv.paidAmount || 0;
                const balance = Math.max(0, inv.total - paid);
                const displayStatus = getDisplayStatus(inv);
                return (
                  <article
                    key={inv.id}
                    onClick={() => onOpenInvoicePreview(inv.id)}
                    className="cursor-pointer rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-light-primary/40 dark:hover:border-dark-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {inv.invoiceNumber}
                        </p>
                        <h3 className="font-title text-title-md truncate mt-0.5">
                          {inv.customer}
                        </h3>
                        <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {inv.issuedDate} · {inv.gstin || 'No GSTIN'}
                        </p>
                      </div>
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${invoiceStatusBadge(
                          inv.status
                        )}`}
                      >
                        {displayStatus}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-body-sm tabular-nums">
                      <div>
                        <span className="block text-[11px] opacity-75">Total</span>
                        <span className="font-title">{formatINR(inv.total)}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] opacity-75">Paid</span>
                        <span className="text-light-success dark:text-dark-success font-medium">
                          {formatINR(paid)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] opacity-75">Due</span>
                        <span className="font-medium">{formatINR(balance)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {inv.gstType === 'intra'
                          ? `CGST ${formatINR(inv.cgst)} + SGST ${formatINR(inv.sgst)}`
                          : `IGST ${formatINR(inv.igst)}`}
                      </span>
                      {onPrintInvoicePdf && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPrintInvoicePdf(inv);
                          }}
                          className="px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-[11px] hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
                        >
                          PDF
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Invoice #
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Customer
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tax Breakdown
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Paid / Balance
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Status &amp; Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {filteredInvoices.map((inv) => {
                  const paid = inv.paidAmount || 0;
                  const balance = Math.max(0, inv.total - paid);
                  const displayStatus =
                    inv.status === 'Paid'
                      ? 'Paid'
                      : paid > 0
                        ? 'Partial'
                        : inv.status;
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => onOpenInvoicePreview(inv.id)}
                      className="cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
                    >
                      <td className="py-gutter-md font-mono text-mono-sm whitespace-nowrap pr-gutter-md">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-gutter-md font-body text-body-md pr-gutter-md">
                        {inv.customer}
                      </td>
                      <td className="py-gutter-md font-body text-body-sm pr-gutter-md">
                        {inv.gstType === 'intra'
                          ? `CGST ${formatINR(inv.cgst)} + SGST ${formatINR(inv.sgst)}`
                          : `IGST ${formatINR(inv.igst)}`}
                      </td>
                      <td className="py-gutter-md tabular-nums font-title whitespace-nowrap pr-gutter-md">
                        {formatINR(inv.total)}
                      </td>
                      <td className="py-gutter-md tabular-nums text-body-sm whitespace-nowrap pr-gutter-md">
                        <span className="block text-light-success dark:text-dark-success">
                          Paid: {formatINR(paid)}
                        </span>
                        <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Due: {formatINR(balance)}
                        </span>
                      </td>
                      <td className="py-gutter-md text-right">
                        <div className="inline-flex items-center gap-gutter-xs">
                          <span
                            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${invoiceStatusBadge(
                              inv.status
                            )}`}
                          >
                            {displayStatus}
                          </span>
                          {onPrintInvoicePdf && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPrintInvoicePdf(inv);
                              }}
                              title="Download / Print PDF Receipt"
                              className="px-2 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-[11px] hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap"
                            >
                              PDF
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </article>
      )}
    </section>
  );
};
