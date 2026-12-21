import React, { useState } from 'react';
import type { Vehicle, VehicleStatus } from '../../types/fleet';

interface FleetViewProps {
  vehicles: Vehicle[];
  onOpenAddVehicle: () => void;
  onSelectVehicle: (vehicleId: string) => void;
}

function vehicleStatusBadge(status: VehicleStatus): string {
  switch (status) {
    case 'Active':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'Expiring':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Grounded':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
}

export const FleetView: React.FC<FleetViewProps> = ({
  vehicles,
  onOpenAddVehicle,
  onSelectVehicle,
}) => {
  const [filterStatus, setFilterStatus] = useState<'All' | VehicleStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = vehicles.filter((v) => {
    const matchesStatus = filterStatus === 'All' || v.status === filterStatus;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      v.regNumber.toLowerCase().includes(q) ||
      v.type.toLowerCase().includes(q) ||
      v.assignedDriver.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const totalRegistered = 43 + vehicles.length; // 48 baseline

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div
            className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            role="tablist"
          >
            {(['All', 'Active', 'Expiring', 'Grounded'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                  filterStatus === status
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter reg. no or driver..."
            className="w-56 px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-body text-body-md"
          />
        </div>

        <button
          type="button"
          onClick={onOpenAddVehicle}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Register Vehicle</span>
        </button>
      </div>

      <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-sm">Tamil Nadu Fleet Roster</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              RC, Fitness Certificate (FC), National Permit &amp; Insurance compliance
            </p>
          </div>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-md tabular-nums">
            {totalRegistered} Registered Units
          </span>
        </header>

        {/* Mobile compact vehicle cards (no horizontal scroll) */}
        <div className="flex flex-col gap-2.5 md:hidden">
          {filtered.length === 0 ? (
            <p className="py-6 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No vehicles match the selected filter.
            </p>
          ) : (
            filtered.map((vehicle) => (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => onSelectVehicle(vehicle.id)}
                className="w-full text-left p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant active:scale-[0.99] transition-all flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {vehicle.regNumber}
                  </span>
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-[11px] whitespace-nowrap ${vehicleStatusBadge(
                      vehicle.status
                    )}`}
                  >
                    {vehicle.status}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {vehicle.type} · Driver: <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{vehicle.assignedDriver}</span>
                </p>
                <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {vehicle.complianceNote}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Desktop full roster table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Reg. Number
                </th>
                <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Vehicle Type
                </th>
                <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Assigned Driver
                </th>
                <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  RC / FC / Permit / Ins.
                </th>
                <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    No vehicles match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((vehicle) => (
                  <tr
                    key={vehicle.id}
                    onClick={() => onSelectVehicle(vehicle.id)}
                    className="cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
                  >
                    <td className="py-gutter-md font-mono text-mono-sm whitespace-nowrap pr-gutter-md">
                      {vehicle.regNumber}
                    </td>
                    <td className="py-gutter-md font-body text-body-md pr-gutter-md">
                      {vehicle.type}
                    </td>
                    <td className="py-gutter-md font-body text-body-md pr-gutter-md">
                      {vehicle.assignedDriver}
                    </td>
                    <td className="py-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pr-gutter-md">
                      {vehicle.complianceNote}
                    </td>
                    <td className="py-gutter-md text-right">
                      <span
                        className={`inline-flex px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${vehicleStatusBadge(
                          vehicle.status
                        )}`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
};
