import React, { useMemo, useState } from 'react';
import { formatINR } from '../../data/initialData';
import type { BookingTrip, FuelLog, GstInvoice } from '../../types/fleet';

interface ReportsAnalyticsViewProps {
  invoices: GstInvoice[];
  fuelLogs: FuelLog[];
  trips?: BookingTrip[];
}

export const ReportsAnalyticsView: React.FC<ReportsAnalyticsViewProps> = ({
  invoices,
  fuelLogs,
  trips = [],
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const collectedRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + i.total, 0);
  const avgFuelEfficiency =
    fuelLogs.length > 0
      ? (
          fuelLogs.reduce((sum, f) => sum + f.efficiencyKmPerL, 0) /
          fuelLogs.length
        ).toFixed(2)
      : '0.00';

  const monthlySeries = useMemo(() => {
    const totalRevLakhs = Number(
      (invoices.reduce((sum, i) => sum + i.total, 0) / 100000).toFixed(2)
    );
    const totalFuelLakhs = Number(
      (fuelLogs.reduce((sum, f) => sum + f.fuelCost, 0) / 100000).toFixed(2)
    );
    const monthName = new Date().toLocaleDateString('en-IN', { month: 'short' });
    const maxVal = Math.max(1, totalRevLakhs, totalFuelLakhs);
    return [
      {
        month: monthName,
        revenueLakhs: totalRevLakhs,
        fuelLakhs: totalFuelLakhs,
        revenuePct: Math.round((totalRevLakhs / maxVal) * 100),
        fuelPct: Math.round((totalFuelLakhs / maxVal) * 100),
      },
    ];
  }, [invoices, fuelLogs]);

  const routeUtilization = useMemo(() => {
    const counts = new Map<string, number>();
    trips.forEach((t) => {
      const key = `${t.origin} ↔ ${t.destination}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    return Array.from(counts.entries())
      .slice(0, 5)
      .map(([route, activeUnits]) => ({
        route,
        activeUnits,
        utilizationPct: Math.round((activeUnits / maxCount) * 100),
      }));
  }, [trips]);

  const activeMetric =
    monthlySeries.find((m) => m.month === hoveredMonth) || monthlySeries[0];

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm">
                Revenue vs Fuel Cost (Last 6 Months)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums mt-gutter-xs">
                {activeMetric.month}: Freight ₹{activeMetric.revenueLakhs.toFixed(1)}L vs Diesel ₹
                {activeMetric.fuelLakhs.toFixed(1)}L
              </p>
            </div>
            <div className="flex items-center gap-gutter-md font-label text-label-sm">
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-sm bg-light-primary dark:bg-dark-primary inline-block" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-sm bg-light-outline-variant dark:bg-dark-outline-variant inline-block" />
                Fuel
              </span>
            </div>
          </header>

          <div className="h-48 flex items-end justify-between gap-gutter-md pt-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            {monthlySeries.map((item) => (
              <button
                key={item.month}
                type="button"
                onMouseEnter={() => setHoveredMonth(item.month)}
                onFocus={() => setHoveredMonth(item.month)}
                className="flex-1 flex flex-col items-center gap-gutter-xs group cursor-pointer"
              >
                <div className="w-full flex items-end gap-1 h-32">
                  <div
                    style={{ height: `${item.revenuePct}%` }}
                    className="flex-1 bg-light-primary dark:bg-dark-primary rounded-t-sm transition-opacity group-hover:opacity-85"
                  />
                  <div
                    style={{ height: `${item.fuelPct}%` }}
                    className="flex-1 bg-light-outline-variant dark:bg-dark-outline-variant rounded-t-sm"
                  />
                </div>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.month}
                </span>
              </button>
            ))}
          </div>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm">
            Top Tamil Nadu Routes &amp; Utilization
          </h2>
          <div className="flex flex-col gap-gutter-md">
            {routeUtilization.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No corridor trips recorded yet. Create a booking to view route utilization.
              </p>
            ) : (
              routeUtilization.map((r) => (
                <div key={r.route}>
                  <div className="flex justify-between font-body text-body-md mb-gutter-xs">
                    <span>{r.route}</span>
                    <span className="tabular-nums font-title">
                      {r.utilizationPct}% Util.
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high">
                    <div
                      style={{ width: `${r.utilizationPct}%` }}
                      className="h-2 rounded-full bg-light-primary dark:bg-dark-primary"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-gutter-md pt-gutter-md mt-auto border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Settled Ledger Invoices
              </p>
              <p className="font-headline text-headline-sm tabular-nums mt-gutter-xs">
                {formatINR(collectedRevenue)}
              </p>
            </div>
            <div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Fleet Avg. Diesel Yield
              </p>
              <p className="font-headline text-headline-sm tabular-nums mt-gutter-xs">
                {avgFuelEfficiency} km/L
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
