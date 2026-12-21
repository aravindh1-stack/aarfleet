import React from 'react';
import { formatINR } from '../../data/initialData';
import type {
  BookingTrip,
  ExpiryAlert,
  GstInvoice,
  LeadItem,
  TripStatus,
  Vehicle,
} from '../../types/fleet';

interface OfficeDashboardViewProps {
  vehicles: Vehicle[];
  trips: BookingTrip[];
  leads: LeadItem[];
  invoices: GstInvoice[];
  expiryAlerts: ExpiryAlert[];
  onNavigateOffice: (path: string) => void;
  onOpenExpiryAction: (alertId: string) => void;
}

function statusPillClass(status: TripStatus): string {
  switch (status) {
    case 'On Time':
    case 'Delivered':
    case 'Dispatched':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'Toll Delay':
    case 'Loading at Dock 3':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Breakdown':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
}

export const OfficeDashboardView: React.FC<OfficeDashboardViewProps> = ({
  vehicles,
  trips,
  leads,
  invoices,
  expiryAlerts,
  onNavigateOffice,
  onOpenExpiryAction,
}) => {
  const totalFleetUnits = vehicles.length;
  const groundedUnits = vehicles.filter((v) => v.status === 'Grounded').length;
  const activeFleetUnits = Math.max(0, totalFleetUnits - groundedUnits);
  const onlinePct =
    totalFleetUnits > 0
      ? ((activeFleetUnits / totalFleetUnits) * 100).toFixed(1)
      : '0.0';

  const ongoingTripsCount = trips.filter((t) => t.status !== 'Delivered').length;
  const delayedCount = trips.filter(
    (t) => t.status === 'Toll Delay' || t.status === 'Breakdown'
  ).length;

  const openLeads = leads.filter((l) => l.stage !== 'Converted').length;
  const quotedLeads = leads.filter((l) => l.stage === 'Quoted').length;
  const pipelineAmount = leads.reduce((sum, l) => sum + l.estimatedValue, 0);

  const monthlyFreightTotal = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const monthlyGstTotal = invoices.reduce(
    (sum, inv) => sum + inv.cgst + inv.sgst + inv.igst,
    0
  );
  const monthlyBillsCount = invoices.length;

  return (
    <section className="flex flex-col gap-4 sm:gap-gutter-lg">
      {/* Top KPI Bento Row — compact 2x2 grid on mobile, 4-col on desktop */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-gutter-lg items-stretch">
        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col justify-between gap-2.5 sm:gap-gutter-md">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-gutter-sm">
            <h2 className="font-title text-[13px] sm:text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active Fleet
            </h2>
            <span className="self-start sm:self-auto inline-flex items-center gap-gutter-xs px-2 sm:px-gutter-sm py-0.5 sm:py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-[11px] sm:text-label-sm whitespace-nowrap shrink-0">
              {onlinePct}% Online
            </span>
          </header>
          <div>
            <p className="font-display text-[24px] leading-tight sm:text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {activeFleetUnits} / {totalFleetUnits}
            </p>
            <p className="font-body text-[12px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 sm:mt-gutter-xs truncate">
              {groundedUnits} in service
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col justify-between gap-2.5 sm:gap-gutter-md">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-gutter-sm">
            <h2 className="font-title text-[13px] sm:text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ongoing Trips
            </h2>
            <span className="self-start sm:self-auto inline-flex items-center gap-gutter-xs px-2 sm:px-gutter-sm py-0.5 sm:py-gutter-xs rounded-full bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-[11px] sm:text-label-sm whitespace-nowrap shrink-0">
              {Math.max(0, delayedCount)} Delayed
            </span>
          </header>
          <div>
            <p className="font-display text-[24px] leading-tight sm:text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {ongoingTripsCount}
            </p>
            <p className="font-body text-[12px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 sm:mt-gutter-xs truncate">
              {ongoingTripsCount === 0 ? 'No active trips' : 'Live dispatch'}
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col justify-between gap-2.5 sm:gap-gutter-md">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-gutter-sm">
            <h2 className="font-title text-[13px] sm:text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Open Leads
            </h2>
            <span className="self-start sm:self-auto inline-flex items-center gap-gutter-xs px-2 sm:px-gutter-sm py-0.5 sm:py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-[11px] sm:text-label-sm whitespace-nowrap shrink-0">
              {quotedLeads} Quoted
            </span>
          </header>
          <div>
            <p className="font-display text-[24px] leading-tight sm:text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {openLeads}
            </p>
            <p className="font-body text-[12px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 sm:mt-gutter-xs truncate">
              {formatINR(pipelineAmount)} pipeline
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest border border-light-inverse-surface dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col justify-between gap-2.5 sm:gap-gutter-md text-light-inverse-on-surface dark:text-dark-on-surface">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-[13px] sm:text-title-md opacity-85">
              Freight &amp; GST
            </h2>
            <span className="material-symbols-outlined text-[18px] sm:text-[20px] opacity-85 shrink-0" aria-hidden="true">
              payments
            </span>
          </header>
          <div>
            <p className="font-display text-[21px] leading-tight sm:text-display-lg-mobile lg:text-display-lg tabular-nums break-words">
              {formatINR(monthlyFreightTotal)}
            </p>
            <p className="font-body text-[12px] sm:text-body-sm opacity-80 mt-0.5 sm:mt-gutter-xs truncate">
              {formatINR(monthlyGstTotal)} GST • {monthlyBillsCount} bills
            </p>
          </div>
        </article>
      </div>

      {/* Middle Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-gutter-lg items-stretch">
        <article className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col gap-3 sm:gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-title-lg sm:text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Live Trip Feed
              </h2>
              <p className="font-body text-[12px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Real-time corridor telemetry
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/bookings/queue')}
              className="font-label text-label-sm sm:text-label-md text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              View All
            </button>
          </header>

          {/* Mobile compact trip cards (no horizontal scroll) */}
          <div className="flex flex-col gap-2.5 md:hidden">
            {trips.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-3 text-center">
                No active trips yet. Create a booking to begin tracking.
              </p>
            ) : (
              trips.slice(0, 6).map((trip) => (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => onNavigateOffice(`/office/bookings/${trip.id}`)}
                  className="w-full text-left p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant active:scale-[0.99] transition-all flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {trip.vehicleReg}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-[11px] whitespace-nowrap ${statusPillClass(
                        trip.status
                      )}`}
                    >
                      {trip.status}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {trip.origin} → {trip.destination}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="truncate">{trip.driverName}</span>
                    <span className="tabular-nums whitespace-nowrap shrink-0">ETA: {trip.eta}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Desktop full table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Vehicle
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Corridor
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Driver
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    ETA
                  </th>
                  <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {trips.slice(0, 6).map((trip) => (
                  <tr
                    key={trip.id}
                    onClick={() => onNavigateOffice(`/office/bookings/${trip.id}`)}
                    className="cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
                  >
                    <td className="py-gutter-md font-mono text-mono-sm whitespace-nowrap pr-gutter-md">
                      {trip.vehicleReg}
                    </td>
                    <td className="py-gutter-md font-body text-body-md pr-gutter-md">
                      {trip.origin} → {trip.destination}
                    </td>
                    <td className="py-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pr-gutter-md">
                      {trip.driverName}
                    </td>
                    <td className="py-gutter-md font-body text-body-md tabular-nums whitespace-nowrap pr-gutter-md">
                      {trip.eta}
                    </td>
                    <td className="py-gutter-md text-right">
                      <span
                        className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${statusPillClass(
                          trip.status
                        )}`}
                      >
                        {trip.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <div className="lg:col-span-4 flex flex-col gap-4 sm:gap-gutter-lg">
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col gap-3 sm:gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Expiry Alerts
              </h2>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm whitespace-nowrap shrink-0">
                {expiryAlerts.length} Urgent
              </span>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {expiryAlerts.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                  All fleet permits, FC, and HMV licenses are up to date.
                </p>
              ) : (
                expiryAlerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => onOpenExpiryAction(alert.id)}
                    className="w-full text-left p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-light-surface-container dark:hover:bg-dark-surface-bright transition-colors duration-state-change flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p
                        className={`${
                          alert.isDriver
                            ? 'font-title text-title-sm'
                            : 'font-mono text-mono-sm'
                        } truncate`}
                      >
                        {alert.subject}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {alert.documentName}
                      </p>
                    </div>
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${
                        alert.severity === 'error'
                          ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                          : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                      }`}
                    >
                      {alert.urgencyLabel}
                    </span>
                  </button>
                ))
              )}
            </div>
          </article>

          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-xl flex flex-col gap-3 sm:gap-gutter-md">
            <h2 className="font-headline text-title-lg sm:text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigateOffice('/office/bookings/new')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  add_road
                </span>
                <span className="font-label text-label-md">Create Booking</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateOffice('/office/drivers/new')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  person_add
                </span>
                <span className="font-label text-label-md">Add Driver</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateOffice('/office/logs/fuel')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  local_gas_station
                </span>
                <span className="font-label text-label-md">Log Fuel</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateOffice('/office/billing')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  request_quote
                </span>
                <span className="font-label text-label-md">GST Invoices</span>
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
