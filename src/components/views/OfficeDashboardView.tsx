import React from 'react';
import { formatINR } from '../../data/initialData';
import type {
  BookingTrip,
  ExpiryAlert,
  GstInvoice,
  LeadItem,
  TripStatus,
  Vehicle,
  ViewId,
} from '../../types/fleet';

interface OfficeDashboardViewProps {
  vehicles: Vehicle[];
  trips: BookingTrip[];
  leads: LeadItem[];
  invoices: GstInvoice[];
  expiryAlerts: ExpiryAlert[];
  onSwitchView: (view: ViewId, subTab?: string) => void;
  onOpenTripDetail: (tripId: string) => void;
  onOpenFuelEntry: () => void;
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
  onSwitchView,
  onOpenTripDetail,
  onOpenFuelEntry,
  onOpenExpiryAction,
}) => {
  const totalFleetUnits = 43 + vehicles.length; // 48 baseline with dynamic additions
  const groundedUnits = vehicles.filter((v) => v.status === 'Grounded').length;
  const activeFleetUnits = totalFleetUnits - 5 - groundedUnits; // 42 / 48 baseline
  const onlinePct = ((activeFleetUnits / totalFleetUnits) * 100).toFixed(1);

  const ongoingTripsCount = 13 + trips.filter((t) => t.status !== 'Delivered').length + 1;
  const delayedCount = 2 + trips.filter((t) => t.status === 'Toll Delay' || t.status === 'Breakdown').length - 1;

  const openLeads = 20 + leads.length;
  const quotedLeads = 5 + leads.filter((l) => l.stage === 'Quoted').length;
  const pipelineAmount = 513300 + leads.reduce((sum, l) => sum + l.estimatedValue, 0);

  const addedInvoicesTotal = invoices
    .slice(3)
    .reduce((sum, inv) => sum + inv.total, 0);
  const addedGstTotal = invoices
    .slice(3)
    .reduce((sum, inv) => sum + inv.cgst + inv.sgst + inv.igst, 0);
  const monthlyFreightTotal = 1845200 + addedInvoicesTotal;
  const monthlyGstTotal = 281471 + addedGstTotal;
  const monthlyBillsCount = 91 + invoices.length;

  return (
    <section className="flex flex-col gap-gutter-lg">
      {/* Top KPI Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active Fleet
            </h2>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm whitespace-nowrap shrink-0">
              {onlinePct}% Online
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {activeFleetUnits} / {totalFleetUnits}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              {5 + groundedUnits} vehicles in scheduled service
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ongoing Trips
            </h2>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm whitespace-nowrap shrink-0">
              {Math.max(0, delayedCount)} Delayed
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {ongoingTripsCount}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Across 7 Tamil Nadu corridors
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Open Leads
            </h2>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm whitespace-nowrap shrink-0">
              {quotedLeads} Quoted
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg-mobile lg:text-display-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {openLeads}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Est. pipeline {formatINR(pipelineAmount)}
            </p>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest border border-light-inverse-surface dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md text-light-inverse-on-surface dark:text-dark-on-surface">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md opacity-85">Monthly Freight &amp; GST</h2>
            <span className="material-symbols-outlined text-[20px] opacity-85" aria-hidden="true">
              payments
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg-mobile lg:text-display-lg tabular-nums">
              {formatINR(monthlyFreightTotal)}
            </p>
            <p className="font-body text-body-sm opacity-80 mt-gutter-xs">
              Includes {formatINR(monthlyGstTotal)} GST • {monthlyBillsCount} bills
            </p>
          </div>
        </article>
      </div>

      {/* Middle Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Live Trip Feed
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Real-time corridor telemetry across Tamil Nadu
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView('bookings-trips', 'next')}
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              View All Trips
            </button>
          </header>

          <div className="overflow-x-auto">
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
                    onClick={() => onOpenTripDetail(trip.id)}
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

        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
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
                          alert.isDriver ? 'font-title text-title-sm' : 'font-mono text-mono-sm'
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

          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => onSwitchView('bookings-trips', 'create')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  add_road
                </span>
                <span className="font-label text-label-md">Create Booking</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchView('drivers-attendance', 'add')}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  person_add
                </span>
                <span className="font-label text-label-md">Add Driver</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchView('logs-billing', 'fuel');
                  onOpenFuelEntry();
                }}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col items-start gap-gutter-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  local_gas_station
                </span>
                <span className="font-label text-label-md">Log Fuel</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchView('logs-billing', 'billing')}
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
