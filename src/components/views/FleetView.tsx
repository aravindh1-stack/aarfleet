import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { BookingTrip, FuelLog, Vehicle } from '../../types/fleet';

interface FleetViewProps {
  vehicles: Vehicle[];
  trips?: BookingTrip[];
  fuelLogs?: FuelLog[];
  onOpenAddVehicle: () => void;
  onSelectVehicle: (vehicleId: string) => void;
}

type FleetFilter =
  | 'All'
  | 'On trip'
  | 'Available'
  | 'In workshop'
  | 'Expiring soon';

function daysUntil(dateStr: string): number {
  if (!dateStr || dateStr === '—') return 999;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return 999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

function formatExpiryChip(dateStr: string): {
  label: string;
  tone: 'ok' | 'soon' | 'now';
} {
  const d = daysUntil(dateStr);
  if (d === 999) return { label: '—', tone: 'ok' };
  const tone = d <= 15 ? 'now' : d <= 30 ? 'soon' : 'ok';
  if (d < 0) return { label: 'Expired', tone: 'now' };
  if (d > 99) {
    const dt = new Date(dateStr);
    const short = dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    });
    return { label: `${short} ${dt.getFullYear()}`, tone };
  }
  return { label: `${d} d`, tone };
}

export const FleetView: React.FC<FleetViewProps> = ({
  vehicles,
  trips = [],
  fuelLogs = [],
  onOpenAddVehicle,
  onSelectVehicle,
}) => {
  const [filter, setFilter] = useState<FleetFilter>('All');

  const activeRegs = useMemo(() => {
    const set = new Set<string>();
    trips.forEach((t) => {
      if (t.status !== 'Delivered') set.add(t.vehicleReg);
    });
    return set;
  }, [trips]);

  const mileageByReg = useMemo(() => {
    const map = new Map<string, number>();
    fuelLogs.forEach((f) => {
      if (f.efficiencyKmPerL > 0 && !map.has(f.vehicleReg)) {
        map.set(f.vehicleReg, f.efficiencyKmPerL);
      }
    });
    return map;
  }, [fuelLogs]);

  const enriched = useMemo(() => {
    return vehicles.map((v) => {
      const displayStatus: Exclude<FleetFilter, 'All' | 'Expiring soon'> =
        v.status === 'Grounded'
          ? 'In workshop'
          : activeRegs.has(v.regNumber)
            ? 'On trip'
            : 'Available';
      const isExpiring = [v.fcExpiry, v.permitExpiry, v.insuranceExpiry].some(
        (d) => daysUntil(d) <= 30
      );
      const actualMileage = mileageByReg.get(v.regNumber) ?? 3.8;
      const targetMileage = 4.2;
      return { v, displayStatus, isExpiring, actualMileage, targetMileage };
    });
  }, [vehicles, activeRegs, mileageByReg]);

  const filtered = useMemo(() => {
    if (filter === 'All') return enriched;
    if (filter === 'Expiring soon') return enriched.filter((x) => x.isExpiring);
    return enriched.filter((x) => x.displayStatus === filter);
  }, [enriched, filter]);

  const tabs: FleetFilter[] = [
    'All',
    'On trip',
    'Available',
    'In workshop',
    'Expiring soon',
  ];

  const statusPillClass = (
    st: Exclude<FleetFilter, 'All' | 'Expiring soon'>
  ) =>
    st === 'On trip'
      ? 'af-s-transit'
      : st === 'Available'
        ? 'af-s-avail'
        : 'af-s-work';

  return (
    <section className="af-rise" aria-label="Fleet">
      <div className="af-page-head">
        <div>
          <h1>Fleet</h1>
          <p>Vehicles, compliance expiry and mileage against target.</p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="af-seg" role="group" aria-label="Filter vehicles">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={filter === tab}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="af-btn af-btn-dark"
            onClick={onOpenAddVehicle}
          >
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Add vehicle</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="af-card af-empty">
          No vehicles match this filter.
        </div>
      ) : (
        <div className="af-vgrid">
          {filtered.map(({ v, displayStatus, actualMileage, targetMileage }) => {
            const pct = Math.min(100, Math.round((actualMileage / targetMileage) * 100));
            const chips = [
              { title: 'RC', ...formatExpiryChip(v.fcExpiry) },
              { title: 'FC', ...formatExpiryChip(v.fcExpiry) },
              { title: 'Permit', ...formatExpiryChip(v.permitExpiry) },
              { title: 'Insurance', ...formatExpiryChip(v.insuranceExpiry) },
            ];
            return (
              <article
                key={v.id}
                className="af-card af-veh"
                style={{ cursor: 'pointer' }}
                tabIndex={0}
                onClick={() => onSelectVehicle(v.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelectVehicle(v.id);
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="af-plate">{v.regNumber}</span>
                  <span className={`af-pill ${statusPillClass(displayStatus)}`}>
                    {displayStatus}
                  </span>
                </div>

                <div>
                  <b>{v.type}</b>{' '}
                  <span className="af-muted">· {v.assignedDriver || 'Unassigned'}</span>
                </div>

                <div className="af-exp">
                  {chips.map((c) => (
                    <div key={c.title} className={c.tone}>
                      <span>{c.title}</span>
                      <span className="af-num">{c.label}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <div
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                    className="af-small"
                  >
                    <span className="af-muted">Mileage</span>
                    <b className="af-num">
                      {actualMileage.toFixed(1)} of {targetMileage.toFixed(1)} km/L
                    </b>
                  </div>
                  <div className="af-meter" style={{ marginTop: 6 }}>
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
