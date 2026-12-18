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
  const [invoiceFilter, setInvoiceFilter] = useState<'All' | InvoiceStatus>('All');

  const tabClass = (active: boolean) =>
    `px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  const filteredInvoices = invoices.filter(
    (inv) => invoiceFilter === 'All' || inv.status === invoiceFilter
  );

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

        <div className="flex items-center gap-gutter-sm">
          {activeTab === 'duty' && (
            <button
              type="button"
              onClick={() => onOpenOdometerModal()}
              className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
            >
              + Update Odometer
            </button>
          )}
          <button
            type="button"
            onClick={onOpenFuelEntry}
            className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
          >
            + Log Diesel Fill
          </button>
        </div>
      </div>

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
                    <tr
                      key={log.id}
                      onClick={() => {
                        if (!isCompleted) onOpenOdometerModal(log.vehicleReg);
                      }}
                      className={
                        isCompleted
                          ? 'opacity-90'
                          : 'cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change'
                      }
                    >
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
          <header className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-sm">
                GST Billing &amp; Invoices
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                CGST/SGST (Tamil Nadu Intra-state) and IGST (Inter-state) ledger
              </p>
            </div>
            <div className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              {(['All', 'Paid', 'Pending', 'Overdue'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setInvoiceFilter(st)}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm whitespace-nowrap ${
                    invoiceFilter === st
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </header>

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
        </article>
      )}
    </section>
  );
};
