import React, { useMemo } from 'react';
import { Wallet } from 'lucide-react';
import { formatINR, formatKm } from '../../data/initialData';
import type { DutyLog, FuelLog, GstInvoice, LogsTab } from '../../types/fleet';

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
  onOpenRecordPayment?: (invoiceId?: string) => void;
  onPrintInvoicePdf: (invoice: GstInvoice) => void;
}

function getInvoiceAgeDays(dateStr: string): number {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.round((Date.now() - d.getTime()) / 86400000));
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
  onOpenRecordPayment,
  onPrintInvoicePdf,
}) => {
  const stats = useMemo(() => {
    let outstanding = 0;
    let overdue = 0;
    let collected = 0;
    const buckets = [0, 0, 0]; // 0-30, 31-60, >60

    for (const inv of invoices) {
      const paid = inv.paidAmount || 0;
      const bal = Math.max(0, inv.total - paid);
      collected += paid;
      outstanding += bal;
      if (inv.status === 'Overdue' && bal > 0) overdue += bal;
      if (bal > 0) {
        const age = getInvoiceAgeDays(inv.issuedDate);
        if (age <= 30) buckets[0] += bal;
        else if (age <= 60) buckets[1] += bal;
        else buckets[2] += bal;
      }
    }

    return { outstanding, overdue, collected, buckets };
  }, [invoices]);

  const bucketTotal = stats.buckets.reduce((a, b) => a + b, 0) || 1;
  const bucketLabels = ['0 to 30 days', '31 to 60 days', 'Over 60 days'];
  const bucketColors = ['var(--mint)', 'var(--amber)', 'var(--violet)'];

  return (
    <section className="af-rise" aria-label="Billing and logs">
      <div className="af-page-head">
        <div>
          <h1>
            {activeTab === 'duty'
              ? 'Duty and odometer logs'
              : activeTab === 'fuel'
                ? 'Fuel and mileage logs'
                : 'GST invoices and collections'}
          </h1>
          <p>
            {activeTab === 'billing'
              ? 'Who owes what, and for how long.'
              : 'Live operational logs synced from driver devices.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="af-seg" role="group" aria-label="Billing sections">
            <button
              type="button"
              aria-pressed={activeTab === 'billing'}
              onClick={() => onNavigateOffice('/office/billing')}
            >
              Invoices
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'duty'}
              onClick={() => onNavigateOffice('/office/logs/duty')}
            >
              Duty logs
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'fuel'}
              onClick={() => onNavigateOffice('/office/logs/fuel')}
            >
              Fuel logs
            </button>
          </div>

          {activeTab === 'billing' && (
            <button
              type="button"
              className="af-btn af-btn-dark"
              onClick={() =>
                onOpenRecordPayment
                  ? onOpenRecordPayment()
                  : invoices[0] && onOpenInvoicePreview(invoices[0].id)
              }
            >
              <Wallet size={18} strokeWidth={1.9} aria-hidden="true" />
              <span>Record payment</span>
            </button>
          )}
          {activeTab === 'fuel' && (
            <button
              type="button"
              className="af-btn af-btn-dark"
              onClick={onOpenFuelEntry}
            >
              + Log fuel fill
            </button>
          )}
          {activeTab === 'duty' && (
            <button
              type="button"
              className="af-btn af-btn-dark"
              onClick={() => onOpenOdometerModal()}
            >
              + Update odometer
            </button>
          )}
        </div>
      </div>

      {/* BILLING TAB */}
      {activeTab === 'billing' && (
        <>
          <div className="af-trio">
            <div className="af-card af-kpi">
              <span className="af-muted" style={{ fontWeight: 700 }}>
                Outstanding
              </span>
              <b className="af-num">{formatINR(stats.outstanding)}</b>
            </div>
            <div className="af-card af-kpi" style={{ background: 'var(--red-soft)' }}>
              <span style={{ fontWeight: 700, color: 'var(--red-ink)' }}>
                Overdue
              </span>
              <b className="af-num" style={{ color: 'var(--red-ink)' }}>
                {formatINR(stats.overdue)}
              </b>
            </div>
            <div className="af-card af-kpi" style={{ background: 'var(--mint-soft)' }}>
              <span style={{ fontWeight: 700 }}>
                Collected, all invoices shown
              </span>
              <b className="af-num">{formatINR(stats.collected)}</b>
            </div>
          </div>

          <div className="af-card" style={{ marginBottom: 14 }}>
            <div className="af-card-head">
              <h2>Outstanding by age</h2>
            </div>
            <div
              className="af-age"
              role="img"
              aria-label={`Outstanding by age: ${bucketLabels
                .map((l, i) => `${l} ${formatINR(stats.buckets[i])}`)
                .join(', ')}`}
            >
              {stats.buckets.map((val, i) =>
                val > 0 ? (
                  <div
                    key={bucketLabels[i]}
                    style={{
                      width: `${(val / bucketTotal) * 100}%`,
                      background: bucketColors[i],
                    }}
                  >
                    {Math.round((val / bucketTotal) * 100)}%
                  </div>
                ) : null
              )}
            </div>
            <div className="af-age-leg">
              {stats.buckets.map((val, i) => (
                <span key={bucketLabels[i]}>
                  <i style={{ background: bucketColors[i] }} />
                  {bucketLabels[i]} · <b className="af-num">{formatINR(val)}</b>
                </span>
              ))}
            </div>
          </div>

          <div className="af-card">
            <div className="af-card-head">
              <h2>Invoices</h2>
            </div>
            <div className="af-tablewrap">
              {invoices.length === 0 ? (
                <div className="af-empty">
                  No invoices yet. Creating a booking generates a GST invoice automatically.
                </div>
              ) : (
                <table className="af-table">
                  <thead>
                    <tr>
                      <th scope="col">Invoice</th>
                      <th scope="col">Party</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Balance</th>
                      <th scope="col">Status</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => {
                      const bal = Math.max(0, inv.total - (inv.paidAmount || 0));
                      const pillCls =
                        inv.status === 'Paid'
                          ? 'af-s-delivered'
                          : inv.status === 'Overdue'
                            ? 'af-s-work'
                            : (inv.paidAmount || 0) > 0
                              ? 'af-s-dispatched'
                              : 'af-s-loading';
                      return (
                        <tr key={inv.id}>
                          <td className="af-mono">
                            {inv.invoiceNumber}
                            <span
                              className="sub"
                              style={{
                                fontFamily: 'var(--display)',
                                fontWeight: 500,
                              }}
                            >
                              Issued {inv.issuedDate}
                            </span>
                          </td>
                          <td>{inv.customer}</td>
                          <td className="af-num">{formatINR(inv.total)}</td>
                          <td className="af-num">
                            <b>{formatINR(bal)}</b>
                          </td>
                          <td>
                            <span className={`af-pill ${pillCls}`}>
                              {inv.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {bal > 0 && (
                                <button
                                  type="button"
                                  className="af-btn af-btn-light af-btn-sm"
                                  onClick={() =>
                                    onOpenRecordPayment
                                      ? onOpenRecordPayment(inv.id)
                                      : onOpenInvoicePreview(inv.id)
                                  }
                                >
                                  Record payment
                                </button>
                              )}
                              <button
                                type="button"
                                className="af-btn af-btn-light af-btn-sm"
                                onClick={() => onPrintInvoicePdf(inv)}
                              >
                                PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

      {/* DUTY LOGS TAB */}
      {activeTab === 'duty' && (
        <div className="af-card">
          <div className="af-tablewrap">
            {dutyLogs.length === 0 ? (
              <div className="af-empty">No duty logs recorded yet.</div>
            ) : (
              <table className="af-table">
                <thead>
                  <tr>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Start km</th>
                    <th scope="col">End km</th>
                    <th scope="col">Distance</th>
                    <th scope="col">Logged</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dutyLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="af-mono">{log.vehicleReg}</td>
                      <td className="af-num">{formatKm(log.startKm)}</td>
                      <td className="af-num">{formatKm(log.endKm)}</td>
                      <td className="af-num">
                        <b>{formatKm(Math.max(0, log.endKm - log.startKm))}</b>
                      </td>
                      <td>{log.loggedAt}</td>
                      <td>
                        <span
                          className={`af-pill ${
                            log.status === 'Completed'
                              ? 'af-s-delivered'
                              : 'af-s-transit'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* FUEL LOGS TAB */}
      {activeTab === 'fuel' && (
        <div className="af-card">
          <div className="af-tablewrap">
            {fuelLogs.length === 0 ? (
              <div className="af-empty">No fuel logs recorded yet.</div>
            ) : (
              <table className="af-table">
                <thead>
                  <tr>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Liters</th>
                    <th scope="col">Cost</th>
                    <th scope="col">Mileage</th>
                    <th scope="col">Logged</th>
                  </tr>
                </thead>
                <tbody>
                  {fuelLogs.map((log) => {
                    const low =
                      log.efficiencyKmPerL > 0 &&
                      log.efficiencyKmPerL < minMileageThreshold;
                    return (
                      <tr key={log.id}>
                        <td className="af-mono">{log.vehicleReg}</td>
                        <td className="af-num">{log.liters} L</td>
                        <td className="af-num">{formatINR(log.fuelCost)}</td>
                        <td>
                          <span
                            className={`af-pill ${
                              low ? 'af-s-work' : 'af-s-delivered'
                            }`}
                          >
                            {log.efficiencyKmPerL.toFixed(2)} km/L
                          </span>
                        </td>
                        <td>{log.loggedAt}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
