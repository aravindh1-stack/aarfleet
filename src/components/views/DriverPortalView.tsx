import React, { useEffect, useState } from 'react';
import { formatINR, formatKm } from '../../data/initialData';
import type {
  AttendanceRecord,
  AuthUser,
  BookingTrip,
  CompanyWorkspace,
  Driver,
  DriverPortalRoute,
  DriverTripStep,
  DutyLog,
  FuelLog,
} from '../../types/fleet';

interface DriverPortalViewProps {
  route: DriverPortalRoute;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  driver: Driver;
  driverAttendance?: AttendanceRecord;
  driverTrips: BookingTrip[];
  driverDutyLogs: DutyLog[];
  driverFuelLogs: FuelLog[];
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateDriver: (route: DriverPortalRoute) => void;
  onLogout: () => void;
  onPunchAttendance: (driverId: string, action: 'in' | 'out') => void;
  onAdvanceTripStep: (tripId: string, nextStep: DriverTripStep) => void;
  onSubmitDriverOdometer: (payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    photoDataUrl?: string;
  }) => void;
  onSubmitDriverFuel: (payload: {
    driverId: string;
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    stationName: string;
    receiptPhotoUrl?: string;
  }) => void;
}

const DRIVER_TRIP_STEPS: DriverTripStep[] = [
  'Accepted',
  'En Route',
  'Reached',
  'Loading',
  'Delivered',
];

export const DriverPortalView: React.FC<DriverPortalViewProps> = ({
  route,
  company,
  driver,
  driverAttendance,
  driverTrips,
  driverDutyLogs,
  driverFuelLogs,
  isDark,
  onToggleTheme,
  onNavigateDriver,
  onLogout,
  onPunchAttendance,
  onAdvanceTripStep,
  onSubmitDriverOdometer,
  onSubmitDriverFuel,
}) => {
  const activeTrip =
    driverTrips.find((t) => t.driverStep !== 'Delivered') || driverTrips[0];
  const latestDuty = driverDutyLogs[0];

  // Odometer form state
  const [startKm, setStartKm] = useState(String(latestDuty?.startKm ?? 142310));
  const [endKm, setEndKm] = useState(String((latestDuty?.endKm ?? 142818) + 25));
  const [odoPhotoPreview, setOdoPhotoPreview] = useState<string | undefined>(
    undefined
  );
  const [odoPhotoName, setOdoPhotoName] = useState<string>('');

  // Fuel form state
  const [fuelLiters, setFuelLiters] = useState('95');
  const [fuelCost, setFuelCost] = useState('8978');
  const [fuelOdo, setFuelOdo] = useState(String((latestDuty?.endKm ?? 142818) + 25));
  const [stationName, setStationName] = useState('Ulundurpet HPCL Highway');
  const [fuelReceiptPreview, setFuelReceiptPreview] = useState<string | undefined>(
    undefined
  );
  const [fuelReceiptName, setFuelReceiptName] = useState<string>('');

  useEffect(() => {
    if (latestDuty) {
      setStartKm(String(latestDuty.startKm));
      setEndKm(String(latestDuty.endKm + 25));
      setFuelOdo(String(latestDuty.endKm + 25));
    }
  }, [latestDuty]);

  const handlePhotoUpload = (
    file: File | undefined,
    setUrl: (url: string | undefined) => void,
    setName: (name: string) => void
  ) => {
    if (!file) return;
    setName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const isCheckedIn =
    driverAttendance &&
    driverAttendance.checkIn !== '—' &&
    driverAttendance.checkOut === '—';
  const isCheckedOut =
    driverAttendance &&
    driverAttendance.checkIn !== '—' &&
    driverAttendance.checkOut !== '—';

  const calculatedDistance = Math.max(
    0,
    Number(endKm || 0) - Number(startKm || 0)
  );

  const navItems: { path: DriverPortalRoute; icon: string; label: string }[] = [
    { path: '/driver/home', icon: 'home', label: 'Home' },
    { path: '/driver/trips', icon: 'route', label: 'Trips' },
    { path: '/driver/odometer', icon: 'speed', label: 'Odometer' },
    { path: '/driver/fuel', icon: 'local_gas_station', label: 'Fuel' },
    { path: '/driver/bills', icon: 'receipt_long', label: 'Bills' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      {/* Mobile-First Sticky Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-8 h-8 shrink-0 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              local_shipping
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-headline text-title-md leading-tight truncate">
              {driver.name}
            </p>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {driver.assignedVehicle} · {company.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Mobile-First Scoped Container */}
      <main className="flex-1 w-full max-w-2xl mx-auto p-gutter-lg pb-24 flex flex-col gap-gutter-lg">
        {/* ROUTE 1: /driver/home */}
        {route === '/driver/home' && (
          <>
            <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assigned Vehicle
                  </span>
                  <h1 className="font-headline text-headline-md font-mono mt-gutter-xs">
                    {driver.assignedVehicle}
                  </h1>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                  {driver.username}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                HMV License: <span className="font-mono">{driver.licenseNumber}</span> •{' '}
                {driver.corridorOrHub}
              </p>
            </article>

            {/* Large Check-In / Check-Out Attendance Punch */}
            <article className="rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest text-light-inverse-on-surface dark:text-dark-on-surface p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-headline-sm">
                    Daily Shift Attendance
                  </h2>
                  <p className="font-body text-body-sm opacity-80 mt-gutter-xs">
                    Syncs live with Office Attendance ({driverAttendance?.shift || 'Morning Shift'})
                  </p>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-white/15 font-label text-label-sm whitespace-nowrap">
                  {driverAttendance?.status || 'Not Punched'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm py-gutter-xs text-body-sm">
                <div className="p-gutter-sm rounded-md bg-white/10">
                  <span className="block opacity-75">Check-In</span>
                  <span className="font-title tabular-nums">
                    {driverAttendance?.checkIn || '—'}
                  </span>
                </div>
                <div className="p-gutter-sm rounded-md bg-white/10">
                  <span className="block opacity-75">Check-Out</span>
                  <span className="font-title tabular-nums">
                    {driverAttendance?.checkOut || '—'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  disabled={Boolean(isCheckedIn)}
                  onClick={() => onPunchAttendance(driver.id, 'in')}
                  className={`py-gutter-md px-gutter-lg rounded-md font-label text-label-lg flex items-center justify-center gap-gutter-xs transition-opacity ${
                    isCheckedIn
                      ? 'bg-white/15 opacity-55 cursor-not-allowed'
                      : 'bg-light-surface-container-lowest dark:bg-dark-primary text-light-primary dark:text-dark-on-primary hover:opacity-95'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    login
                  </span>
                  <span>{isCheckedIn ? 'Checked In' : 'Check-In Shift'}</span>
                </button>

                <button
                  type="button"
                  disabled={!isCheckedIn || Boolean(isCheckedOut)}
                  onClick={() => onPunchAttendance(driver.id, 'out')}
                  className={`py-gutter-md px-gutter-lg rounded-md border border-white/30 font-label text-label-lg flex items-center justify-center gap-gutter-xs transition-opacity ${
                    !isCheckedIn || isCheckedOut
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    logout
                  </span>
                  <span>{isCheckedOut ? 'Checked Out' : 'Check-Out Shift'}</span>
                </button>
              </div>
            </article>

            {/* Today's Trip Summary */}
            {activeTrip ? (
              <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-sm">
                    {activeTrip.bookingCode}
                  </span>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm">
                    {activeTrip.driverStep}
                  </span>
                </div>
                <div>
                  <h2 className="font-headline text-headline-sm">
                    Today&apos;s Trip: {activeTrip.origin} → {activeTrip.destination}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                    ETA {activeTrip.eta} • {activeTrip.distanceKm} km •{' '}
                    {activeTrip.consignee}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateDriver('/driver/trips')}
                  className="w-full py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Open Trip Controls
                </button>
              </article>
            ) : (
              <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No active trips assigned today. Check with {company.hub_city} dispatch.
                </p>
              </article>
            )}
          </>
        )}

        {/* ROUTE 2: /driver/trips */}
        {route === '/driver/trips' && (
          <div className="flex flex-col gap-gutter-lg">
            <h1 className="font-headline text-headline-md">
              Assigned Trips &amp; Next Booking
            </h1>

            {driverTrips.length === 0 ? (
              <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No trips assigned to {driver.name}.
                </p>
              </article>
            ) : (
              driverTrips.map((trip) => {
                const currentIdx = DRIVER_TRIP_STEPS.indexOf(trip.driverStep);
                const nextStep = DRIVER_TRIP_STEPS[currentIdx + 1];

                return (
                  <article
                    key={trip.id}
                    className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-mono text-mono-sm">
                        {trip.bookingCode} • {trip.vehicleReg}
                      </span>
                      <span className="px-gutter-md py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                        {trip.driverStep}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-headline text-headline-sm">
                        {trip.origin} → {trip.destination} ({trip.distanceKm} km)
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                        ETA {trip.eta} • Consignee: {trip.consignee}
                      </p>
                    </div>

                    <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high font-body text-body-sm">
                      <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-xs">
                        Cargo Summary
                      </span>
                      <span>{trip.cargoSummary}</span>
                    </div>

                    {/* Stepper Progression */}
                    <div className="flex flex-wrap gap-gutter-xs">
                      {DRIVER_TRIP_STEPS.map((step, idx) => {
                        const completed = idx <= currentIdx;
                        return (
                          <button
                            key={step}
                            type="button"
                            onClick={() => onAdvanceTripStep(trip.id, step)}
                            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors ${
                              completed
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {step}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                      <a
                        href={`tel:${trip.dispatchPhone}`}
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          call
                        </span>
                        <span>Call Dispatch</span>
                      </a>

                      {nextStep ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceTripStep(trip.id, nextStep)}
                          className="flex-1 sm:flex-none px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                        >
                          Mark {nextStep} →
                        </button>
                      ) : (
                        <span className="font-label text-label-md text-light-success dark:text-dark-success">
                          Trip Completed
                        </span>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* ROUTE 3: /driver/odometer */}
        {route === '/driver/odometer' && (
          <div className="flex flex-col gap-gutter-lg">
            <h1 className="font-headline text-headline-md">
              Odometer &amp; Duty Meter
            </h1>

            <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmitDriverOdometer({
                    driverId: driver.id,
                    vehicleReg: driver.assignedVehicle,
                    startKm: Number(startKm || 0),
                    endKm: Number(endKm || 0),
                    photoDataUrl: odoPhotoPreview,
                  });
                }}
                className="flex flex-col gap-gutter-md"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      Start KM
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={startKm}
                      onChange={(e) => setStartKm(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      End KM
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={endKm}
                      onChange={(e) => setEndKm(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                    />
                  </div>
                </div>

                <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Auto-Calculated Distance
                  </span>
                  <span className="font-headline text-headline-sm tabular-nums">
                    {formatKm(calculatedDistance)}
                  </span>
                </div>

                <div>
                  <label className="block font-label text-label-md mb-gutter-xs">
                    Meter Photo (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handlePhotoUpload(
                        e.target.files?.[0],
                        setOdoPhotoPreview,
                        setOdoPhotoName
                      )
                    }
                    className="w-full text-body-sm font-body file:mr-gutter-md file:py-gutter-xs file:px-gutter-md file:rounded-md file:border file:border-light-outline-variant dark:file:border-dark-outline-variant file:bg-light-surface-container dark:file:bg-dark-surface-container-high file:font-label file:text-label-sm"
                  />
                  {odoPhotoPreview && (
                    <div className="mt-gutter-sm flex items-center gap-gutter-sm">
                      <img
                        src={odoPhotoPreview}
                        alt="Odometer meter preview"
                        className="w-16 h-16 rounded-md object-cover border border-light-outline-variant dark:border-dark-outline-variant"
                      />
                      <span className="font-body text-body-sm truncate">
                        {odoPhotoName}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Sync Odometer to Office
                </button>
              </form>
            </article>

            {driverDutyLogs.length > 0 && (
              <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-sm">
                <h2 className="font-title text-title-md">Recent Duty Logs</h2>
                {driverDutyLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between gap-gutter-sm"
                  >
                    <div>
                      <p className="font-mono text-mono-sm">{log.vehicleReg}</p>
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {formatKm(log.startKm)} → {formatKm(log.endKm)}
                      </p>
                    </div>
                    <span className="font-title text-title-sm tabular-nums">
                      {formatKm(Math.max(0, log.endKm - log.startKm))}
                    </span>
                  </div>
                ))}
              </article>
            )}
          </div>
        )}

        {/* ROUTE 4: /driver/fuel */}
        {route === '/driver/fuel' && (
          <div className="flex flex-col gap-gutter-lg">
            <h1 className="font-headline text-headline-md">
              Log Diesel &amp; Recent Fills
            </h1>

            <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmitDriverFuel({
                    driverId: driver.id,
                    vehicleReg: driver.assignedVehicle,
                    liters: Math.max(1, Number(fuelLiters || 0)),
                    fuelCost: Math.max(0, Number(fuelCost || 0)),
                    odometerKm: Math.max(0, Number(fuelOdo || 0)),
                    stationName: stationName.trim() || 'Highway Diesel Bunk',
                    receiptPhotoUrl: fuelReceiptPreview,
                  });
                }}
                className="flex flex-col gap-gutter-md"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      Liters Filled
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={fuelLiters}
                      onChange={(e) => setFuelLiters(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      Total Cost (INR)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={fuelCost}
                      onChange={(e) => setFuelCost(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      Odometer Reading (km)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={fuelOdo}
                      onChange={(e) => setFuelOdo(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-md mb-gutter-xs">
                      Fuel Station Name
                    </label>
                    <input
                      type="text"
                      required
                      value={stationName}
                      onChange={(e) => setStationName(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label text-label-md mb-gutter-xs">
                    Receipt Photo Upload
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handlePhotoUpload(
                        e.target.files?.[0],
                        setFuelReceiptPreview,
                        setFuelReceiptName
                      )
                    }
                    className="w-full text-body-sm font-body file:mr-gutter-md file:py-gutter-xs file:px-gutter-md file:rounded-md file:border file:border-light-outline-variant dark:file:border-dark-outline-variant file:bg-light-surface-container dark:file:bg-dark-surface-container-high file:font-label file:text-label-sm"
                  />
                  {fuelReceiptPreview && (
                    <div className="mt-gutter-sm flex items-center gap-gutter-sm">
                      <img
                        src={fuelReceiptPreview}
                        alt="Fuel receipt preview"
                        className="w-16 h-16 rounded-md object-cover border border-light-outline-variant dark:border-dark-outline-variant"
                      />
                      <span className="font-body text-body-sm truncate">
                        {fuelReceiptName}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Submit Fuel Entry
                </button>
              </form>
            </article>

            {/* Read-only recent fuel logs */}
            <article className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-sm">
              <h2 className="font-title text-title-md">
                Your Recent Fuel Logs (Read-Only)
              </h2>
              {driverFuelLogs.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No diesel fills logged yet for {driver.assignedVehicle}.
                </p>
              ) : (
                driverFuelLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between gap-gutter-sm"
                  >
                    <div>
                      <p className="font-title text-title-sm tabular-nums">
                        {log.liters} L · {formatINR(log.fuelCost)}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {log.loggedAt}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm tabular-nums">
                      {log.efficiencyKmPerL.toFixed(2)} km/L
                    </span>
                  </div>
                ))
              )}
            </article>
          </div>
        )}

        {/* ROUTE 5: /driver/bills */}
        {route === '/driver/bills' && (
          <div className="flex flex-col gap-gutter-lg">
            <div>
              <h1 className="font-headline text-headline-md">
                Freight Balance &amp; Personal Batta
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Read-only trip collection summary and daily allowance status
              </p>
            </div>

            {driverTrips.map((trip) => {
              const balanceToCollect = Math.max(
                0,
                trip.totalPayable - trip.advancePaid
              );
              return (
                <article
                  key={trip.id}
                  className="rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div>
                      <span className="font-mono text-mono-sm block">
                        {trip.bookingCode}
                      </span>
                      <h2 className="font-title text-title-lg">
                        {trip.origin} → {trip.destination}
                      </h2>
                    </div>
                    <span
                      className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                        trip.battaStatus === 'Settled' ||
                        trip.battaStatus === 'Approved'
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                      }`}
                    >
                      Batta {trip.battaStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm">
                    <div>
                      <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Freight Balance to Collect
                      </span>
                      <span className="font-headline text-headline-sm tabular-nums">
                        {formatINR(balanceToCollect)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Personal Batta Allowance
                      </span>
                      <span className="font-headline text-headline-sm tabular-nums">
                        {formatINR(trip.driverBatta)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Consignee
                      </span>
                      <span>{trip.consignee}</span>
                    </div>
                    <div>
                      <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Advance Already Received
                      </span>
                      <span className="tabular-nums">
                        {formatINR(trip.advancePaid)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky Mobile-First Driver Bottom Navigation */}
      <nav
        aria-label="Driver Portal Navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs grid grid-cols-5 gap-gutter-xs"
      >
        {navItems.map((item) => {
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigateDriver(item.path)}
              className={`flex flex-col items-center justify-center py-gutter-xs rounded-md font-label text-label-sm ${
                active
                  ? 'text-light-on-surface dark:text-dark-on-surface bg-light-surface-container dark:bg-dark-surface-container'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
