import React, { useMemo, useState } from 'react';
import { formatINR, formatKm } from '../../data/initialData';
import type {
  BookingTrip,
  DutyLog,
  FuelLog,
  GstInvoice,
  Vehicle,
} from '../../types/fleet';

interface ReportsAnalyticsViewProps {
  invoices: GstInvoice[];
  fuelLogs: FuelLog[];
  trips?: BookingTrip[];
  dutyLogs?: DutyLog[];
  vehicles?: Vehicle[];
}

export const ReportsAnalyticsView: React.FC<ReportsAnalyticsViewProps> = ({
  invoices,
  fuelLogs,
  trips = [],
  dutyLogs = [],
  vehicles = [],
}) => {
  const [gstView, setGstView] = useState<'all' | 'intra' | 'inter'>('all');

  const stats = useMemo(() => {
    const filteredInv = invoices.filter(
      (i) => gstView === 'all' || i.gstType === gstView
    );
    const totalBilled = filteredInv.reduce((s, i) => s + i.total, 0);
    const totalPaid = filteredInv.reduce(
      (s, i) => s + (i.paidAmount ?? (i.status === 'Paid' ? i.total : 0)),
      0
    );
    const totalPending = Math.max(0, totalBilled - totalPaid);
    const totalOverdue = filteredInv
      .filter((i) => i.status === 'Overdue')
      .reduce((s, i) => s + Math.max(0, i.total - (i.paidAmount || 0)), 0);

    const cgst = filteredInv.reduce((s, i) => s + (i.cgst || 0), 0);
    const sgst = filteredInv.reduce((s, i) => s + (i.sgst || 0), 0);
    const igst = filteredInv.reduce((s, i) => s + (i.igst || 0), 0);
    const totalGst = cgst + sgst + igst;

    const totalFuelCost = fuelLogs.reduce((s, f) => s + (f.fuelCost || 0), 0);
    const totalFuelLiters = fuelLogs.reduce((s, f) => s + (f.liters || 0), 0);
    const avgFuelEfficiency =
      fuelLogs.length > 0
        ? fuelLogs.reduce((s, f) => s + (f.efficiencyKmPerL || 0), 0) /
          fuelLogs.length
        : 0;

    const totalDistanceKm = dutyLogs.reduce(
      (s, d) => s + Math.max(0, d.endKm - d.startKm),
      0
    );
    const costPerKm = totalDistanceKm > 0 ? totalFuelCost / totalDistanceKm : 0;

    const deliveredTrips = trips.filter((t) => t.status === 'Delivered').length;
    const activeTrips = trips.length - deliveredTrips;
    const completionPct =
      trips.length > 0 ? Math.round((deliveredTrips / trips.length) * 100) : 0;

    const collectionPct =
      totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;
    const netOperating = totalBilled - totalFuelCost;
    const marginPct =
      totalBilled > 0 ? Math.round((netOperating / totalBilled) * 100) : 0;

    const paidPct = totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 0;
    const overduePct = totalBilled > 0 ? (totalOverdue / totalBilled) * 100 : 0;
    const pendingPct = Math.max(0, 100 - paidPct - overduePct);

    return {
      invCount: filteredInv.length,
      totalBilled,
      totalPaid,
      totalPending,
      totalOverdue,
      cgst,
      sgst,
      igst,
      totalGst,
      totalFuelCost,
      totalFuelLiters,
      avgFuelEfficiency,
      totalDistanceKm,
      costPerKm,
      deliveredTrips,
      activeTrips,
      completionPct,
      collectionPct,
      netOperating,
      marginPct,
      paidPct,
      overduePct,
      pendingPct,
    };
  }, [invoices, fuelLogs, trips, dutyLogs, gstView]);

  const corridorLeaderboard = useMemo(() => {
    const map = new Map<
      string,
      { trips: number; revenue: number; distanceKm: number }
    >();
    trips.forEach((t) => {
      const key = `${t.origin} ↔ ${t.destination}`;
      const prev = map.get(key) || { trips: 0, revenue: 0, distanceKm: 0 };
      map.set(key, {
        trips: prev.trips + 1,
        revenue: prev.revenue + (t.totalPayable || 0),
        distanceKm: prev.distanceKm + (t.distanceKm || 0),
      });
    });
    const list = Array.from(map.entries())
      .map(([route, val]) => ({ route, ...val }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
    const maxRev = Math.max(1, ...list.map((l) => l.revenue));
    return list.map((l) => ({ ...l, pct: Math.round((l.revenue / maxRev) * 100) }));
  }, [trips]);

  const vehiclePerformance = useMemo(() => {
    const map = new Map<
      string,
      { liters: number; cost: number; mileageSum: number; fills: number }
    >();
    fuelLogs.forEach((f) => {
      const prev = map.get(f.vehicleReg) || {
        liters: 0,
        cost: 0,
        mileageSum: 0,
        fills: 0,
      };
      map.set(f.vehicleReg, {
        liters: prev.liters + (f.liters || 0),
        cost: prev.cost + (f.fuelCost || 0),
        mileageSum: prev.mileageSum + (f.efficiencyKmPerL || 0),
        fills: prev.fills + 1,
      });
    });
    return Array.from(map.entries())
      .map(([reg, v]) => ({
        reg,
        liters: v.liters,
        cost: v.cost,
        avgMileage: v.fills > 0 ? v.mileageSum / v.fills : 0,
        fills: v.fills,
      }))
      .sort((a, b) => b.avgMileage - a.avgMileage);
  }, [fuelLogs]);

  const revVsFuelMax = Math.max(1, stats.totalBilled, stats.totalFuelCost);
  const revBarPct = Math.round((stats.totalBilled / revVsFuelMax) * 100);
  const fuelBarPct = Math.round((stats.totalFuelCost / revVsFuelMax) * 100);
  const marginBarPct = Math.max(
    0,
    Math.round((stats.netOperating / revVsFuelMax) * 100)
  );

  return (
    <section className="flex flex-col gap-gutter-lg">
      {/* Header & Tax Regime Filter */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-sm">
            Fleet &amp; Revenue Intelligence
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Real-time financial margins, GST liability, corridor revenue, and diesel efficiency.
          </p>
        </div>

        <div className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {(
            [
              ['all', 'All Tax'],
              ['intra', 'CGST + SGST'],
              ['inter', 'IGST Only'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setGstView(val)}
              className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
                gstView === val
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Executive KPI Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Gross Freight Billed
            </span>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-[11px] tabular-nums">
              {stats.collectionPct}% Collected
            </span>
          </div>
          <p className="font-display text-display-md tabular-nums">
            {formatINR(stats.totalBilled)}
          </p>
          <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              style={{ width: `${stats.collectionPct}%` }}
              className="h-full bg-light-success dark:bg-dark-success rounded-full transition-all"
            />
          </div>
          <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {stats.invCount} invoice(s) · Paid {formatINR(stats.totalPaid)}
          </p>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Net Operating Margin
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-[11px] tabular-nums ${
                stats.marginPct >= 0
                  ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                  : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
              }`}
            >
              {stats.marginPct}% Margin
            </span>
          </div>
          <p className="font-display text-display-md tabular-nums">
            {formatINR(stats.netOperating)}
          </p>
          <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Revenue minus {formatINR(stats.totalFuelCost)} diesel cost
          </p>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Fleet Diesel Yield
            </span>
            <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {stats.totalFuelLiters.toLocaleString('en-IN')} L
            </span>
          </div>
          <p className="font-display text-display-md tabular-nums">
            {stats.avgFuelEfficiency.toFixed(2)}{' '}
            <span className="text-title-md font-normal opacity-70">km/L</span>
          </p>
          <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {stats.costPerKm > 0
              ? `Running cost: ₹${stats.costPerKm.toFixed(2)} / km`
              : `${formatKm(stats.totalDistanceKm)} odometer logged`}
          </p>
        </article>

        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Trip Completion Rate
            </span>
            <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {vehicles.length} Vehicle(s)
            </span>
          </div>
          <p className="font-display text-display-md tabular-nums">
            {stats.completionPct}%
          </p>
          <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {stats.deliveredTrips} delivered · {stats.activeTrips} active
          </p>
        </article>
      </div>

      {/* Middle Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Revenue vs Fuel vs Margin Visual Bar Comparison */}
        <article className="lg:col-span-7 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm">
              Revenue vs Fuel Cost vs Margin
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Live comparison of billed freight against diesel expenses.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div>
              <div className="flex justify-between font-body text-body-sm mb-1.5">
                <span className="font-label">Gross Revenue</span>
                <span className="tabular-nums font-title">
                  {formatINR(stats.totalBilled)}
                </span>
              </div>
              <div className="w-full h-5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  style={{ width: `${revBarPct}%` }}
                  className="h-full rounded-md bg-light-primary dark:bg-dark-primary transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-body text-body-sm mb-1.5">
                <span className="font-label">Diesel Expense</span>
                <span className="tabular-nums font-title">
                  {formatINR(stats.totalFuelCost)}
                </span>
              </div>
              <div className="w-full h-5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  style={{ width: `${fuelBarPct}%` }}
                  className="h-full rounded-md bg-light-warning dark:bg-dark-warning transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-body text-body-sm mb-1.5">
                <span className="font-label">Net Margin (Before Batta/Tolls)</span>
                <span className="tabular-nums font-title">
                  {formatINR(stats.netOperating)}
                </span>
              </div>
              <div className="w-full h-5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  style={{ width: `${marginBarPct}%` }}
                  className="h-full rounded-md bg-light-success dark:bg-dark-success transition-all"
                />
              </div>
            </div>
          </div>
        </article>

        {/* Payment Collection & GST Breakdown */}
        <article className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-sm">
              Collection Health
            </h3>
            <div className="w-full h-4 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
              <div
                style={{ width: `${stats.paidPct}%` }}
                className="h-full bg-light-success dark:bg-dark-success"
                title="Paid"
              />
              <div
                style={{ width: `${stats.pendingPct}%` }}
                className="h-full bg-light-warning dark:bg-dark-warning"
                title="Pending / Partial"
              />
              <div
                style={{ width: `${stats.overduePct}%` }}
                className="h-full bg-light-error dark:bg-dark-error"
                title="Overdue"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 font-body text-[12px] tabular-nums">
              <div>
                <span className="inline-block w-2 h-2 rounded-full bg-light-success dark:bg-dark-success mr-1" />
                Paid: <strong>{formatINR(stats.totalPaid)}</strong>
              </div>
              <div>
                <span className="inline-block w-2 h-2 rounded-full bg-light-warning dark:bg-dark-warning mr-1" />
                Pending: <strong>{formatINR(stats.totalPending)}</strong>
              </div>
              <div>
                <span className="inline-block w-2 h-2 rounded-full bg-light-error dark:bg-dark-error mr-1" />
                Overdue: <strong>{formatINR(stats.totalOverdue)}</strong>
              </div>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-title text-title-sm">GST Liability Summary</h4>
              <span className="font-title text-title-sm tabular-nums">
                {formatINR(stats.totalGst)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm pt-1 text-body-sm tabular-nums">
              <div className="p-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="block text-[11px] opacity-70">CGST (6%)</span>
                <span className="font-title">{formatINR(stats.cgst)}</span>
              </div>
              <div className="p-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="block text-[11px] opacity-70">SGST (6%)</span>
                <span className="font-title">{formatINR(stats.sgst)}</span>
              </div>
              <div className="p-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="block text-[11px] opacity-70">IGST (12%)</span>
                <span className="font-title">{formatINR(stats.igst)}</span>
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* Bottom Leaderboards Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {/* Top Corridors by Revenue */}
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-sm">
            Top Corridors by Revenue
          </h3>
          {corridorLeaderboard.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No corridor trips recorded yet. Create a booking to see ranked revenue lanes.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {corridorLeaderboard.map((r, idx) => (
                <div key={r.route}>
                  <div className="flex justify-between font-body text-body-sm mb-1">
                    <span className="font-medium">
                      #{idx + 1} {r.route}
                    </span>
                    <span className="tabular-nums font-title">
                      {formatINR(r.revenue)} · {r.trips} trip(s)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high">
                    <div
                      style={{ width: `${r.pct}%` }}
                      className="h-2 rounded-full bg-light-primary dark:bg-dark-primary transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* Vehicle Diesel Efficiency Leaderboard */}
        <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-sm">
            Vehicle Diesel Efficiency Ranking
          </h3>
          {vehiclePerformance.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No diesel logs synced yet. Fuel entries from the Driver App will rank here automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {vehiclePerformance.map((v) => (
                <div
                  key={v.reg}
                  className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm"
                >
                  <div>
                    <p className="font-mono text-mono-sm font-medium">{v.reg}</p>
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {v.liters} L · {formatINR(v.cost)} ({v.fills} fill(s))
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-label text-label-sm tabular-nums ${
                      v.avgMileage >= 3.2
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                    }`}
                  >
                    {v.avgMileage.toFixed(2)} km/L
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </section>
  );
};
