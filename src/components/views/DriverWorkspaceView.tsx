import React from 'react';
import { formatINR } from '../../data/initialData';
import type { BookingTrip, Driver, TripStatus } from '../../types/fleet';

interface DriverWorkspaceViewProps {
  drivers: Driver[];
  activeDriverId: string;
  trips: BookingTrip[];
  onSelectDriver: (driverId: string) => void;
  onOpenOdometerModal: (tripId: string, vehicleReg: string) => void;
  onOpenFuelModal: (vehicleReg: string) => void;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
}

export const DriverWorkspaceView: React.FC<DriverWorkspaceViewProps> = ({
  drivers,
  activeDriverId,
  trips,
  onSelectDriver,
  onOpenOdometerModal,
  onOpenFuelModal,
  onUpdateTripStatus,
}) => {
  const activeDriver =
    drivers.find((d) => d.id === activeDriverId) || drivers[0];
  const activeTrip =
    trips.find((t) => t.driverName === activeDriver?.name) || trips[0];

  if (!activeDriver || !activeTrip) return null;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active Driver Console:
          </span>
          <select
            value={activeDriver.id}
            onChange={(e) => onSelectDriver(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-title text-title-sm"
          >
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.assignedVehicle})
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {activeDriver.licenseNumber}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-7 rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest text-light-inverse-on-surface dark:text-dark-on-surface p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-sm opacity-80">
              {activeTrip.vehicleReg} • {activeTrip.vehicleType.split(' ')[0]}{' '}
              {activeTrip.vehicleType.split(' ')[1] || ''}
            </span>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
              {activeTrip.status === 'On Time' ? 'On Trip' : activeTrip.status}
            </span>
          </div>

          <div>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
              {activeTrip.origin} → {activeTrip.destination}
            </h2>
            <p className="font-body text-body-md opacity-80 mt-gutter-xs">
              Driver: {activeDriver.name} • ETA {activeTrip.eta} •{' '}
              {activeTrip.distanceKm} km
            </p>
          </div>

          <div className="flex flex-wrap gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                onOpenOdometerModal(activeTrip.id, activeTrip.vehicleReg)
              }
              className="px-gutter-lg py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-primary text-light-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Update Odometer
            </button>
            <button
              type="button"
              onClick={() => onOpenFuelModal(activeTrip.vehicleReg)}
              className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline/40 font-label text-label-lg"
            >
              Log Fuel
            </button>
            {activeTrip.status !== 'Delivered' && (
              <button
                type="button"
                onClick={() => onUpdateTripStatus(activeTrip.id, 'Delivered')}
                className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline/40 font-label text-label-lg"
              >
                Mark Delivered
              </button>
            )}
          </div>
        </article>

        <article className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-sm mb-gutter-md">
              Driver Batta &amp; Next Pickup
            </h3>
            <div className="flex flex-col gap-gutter-sm font-body text-body-md">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Trip Batta
                </span>
                <span className="tabular-nums font-title">
                  {formatINR(activeTrip.driverBatta)}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-md">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Next Pickup
                </span>
                <span className="font-title text-right">
                  {activeTrip.nextPickup}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-md">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Consignee
                </span>
                <span className="text-right">{activeTrip.consignee}</span>
              </div>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeTrip.telemetryNote}
            </p>
          </div>
        </article>
      </div>
    </div>
  );
};
