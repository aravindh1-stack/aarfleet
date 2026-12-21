import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../BrandLogo';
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
  'Loading',
  'Accepted',
  'En Route',
  'Reached',
  'Delivered',
];

const DRIVER_STEP_LABELS: Record<DriverTripStep, string> = {
  Loading: 'Loading',
  Accepted: 'Dispatched',
  'En Route': 'En Route',
  Reached: 'Reached',
  Delivered: 'Delivered',
};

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

  // Start / End Odometer popup tied to Load lifecycle
  const [tripOdoPrompt, setTripOdoPrompt] = useState<{
    trip: BookingTrip;
    nextStep: DriverTripStep;
    mode: 'start' | 'end';
  } | null>(null);
  const [promptOdoKm, setPromptOdoKm] = useState('');
  const [promptFuelRange, setPromptFuelRange] = useState('');
  const [podReceiverName, setPodReceiverName] = useState('');
  const [podReceiverPhone, setPodReceiverPhone] = useState('');
  const [podPhotoPreview, setPodPhotoPreview] = useState<string | undefined>(undefined);
  const [isUpdatingStep, setIsUpdatingStep] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // En-route fuel fill popup tied directly to active load
  const [enRouteFuelTrip, setEnRouteFuelTrip] = useState<BookingTrip | null>(null);
  const [erLiters, setErLiters] = useState('');
  const [erCost, setErCost] = useState('');
  const [erStation, setErStation] = useState('');
  const [isSavingErFuel, setIsSavingErFuel] = useState(false);

  const handleRequestTripStep = (trip: BookingTrip, nextStep: DriverTripStep) => {
    if (nextStep === 'Accepted') {
      const lastEnd = driverDutyLogs.find((d) => d.vehicleReg === trip.vehicleReg)?.endKm;
      setPromptOdoKm(lastEnd ? String(lastEnd) : '');
      setPromptFuelRange('');
      setTripOdoPrompt({ trip, nextStep, mode: 'start' });
      return;
    }
    if (nextStep === 'Delivered') {
      const lastDuty = driverDutyLogs.find((d) => d.vehicleReg === trip.vehicleReg);
      setPromptOdoKm(lastDuty ? String(lastDuty.endKm) : '');
      setPromptFuelRange('');
      setPodReceiverName('');
      setPodReceiverPhone('');
      setPodPhotoPreview(undefined);
      setTripOdoPrompt({ trip, nextStep, mode: 'end' });
      return;
    }
    onAdvanceTripStep(trip.id, nextStep);
  };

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
    { path: '/driver/bills', icon: 'receipt_long', label: 'Bills' },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:sticky top-0 left-0 h-screen w-64 shrink-0 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-r border-light-outline-variant dark:border-dark-outline-variant flex-col justify-between">
        <div className="p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-2.5 px-gutter-xs">
            <BrandLogo className="h-8 w-auto object-contain shrink-0" />
            <div className="min-w-0">
              <p className="font-headline font-bold text-title-md leading-tight truncate">
                AarFleet
              </p>
              <p className="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Driver Portal
              </p>
            </div>
          </div>

          <nav aria-label="Driver Desktop Navigation" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigateDriver(item.path)}
                  className={`w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-gutter-lg py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
          <p className="font-title text-title-sm truncate">{driver.name}</p>
          <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {driver.username} · {driver.assignedVehicle}
          </p>
          <p className="font-mono text-[10px] text-light-on-surface-variant/70 dark:text-dark-on-surface-variant/70 pt-1">
            AarGa Hub. · v0.0.1
          </p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Responsive Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="lg:hidden">
              <BrandLogo className="h-8 w-auto object-contain shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="font-headline text-title-md lg:text-headline-sm leading-tight truncate">
                {navItems.find((i) => i.path === route)?.label || 'Driver Home'}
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
              className="w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Responsive Main Container (Full-width on desktop, comfy on mobile) */}
        <main className="flex-1 w-full px-gutter-lg lg:px-gutter-xl py-gutter-lg pb-24 lg:pb-gutter-xl flex flex-col gap-gutter-lg">
          {!isOnline && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-md bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                wifi_off
              </span>
              You are offline — reconnect before submitting trip updates.
            </div>
          )}
        {/* ROUTE 1: /driver/home */}
        {route === '/driver/home' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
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
          </div>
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

                    {/* Forward-Only Stepper Progression (Synced with Office Portal) */}
                    <div className="flex flex-wrap gap-gutter-xs">
                      {DRIVER_TRIP_STEPS.map((step, idx) => {
                        const completed = idx <= currentIdx;
                        const isLocked = idx <= currentIdx;
                        return (
                          <button
                            key={step}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleRequestTripStep(trip, step)}
                            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors disabled:cursor-not-allowed ${
                              completed
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:opacity-90'
                            }`}
                          >
                            {DRIVER_STEP_LABELS[step]}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <a
                          href={`tel:${trip.dispatchPhone}`}
                          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            call
                          </span>
                          <span>Call Dispatch</span>
                        </a>
                        {trip.driverStep !== 'Delivered' && trip.driverStep !== 'Loading' && (
                          <button
                            type="button"
                            onClick={() => {
                              setErLiters('');
                              setErCost('');
                              setErStation('');
                              setEnRouteFuelTrip(trip);
                            }}
                            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              local_gas_station
                            </span>
                            <span>+ Fuel Fill</span>
                          </button>
                        )}
                      </div>

                      {nextStep ? (
                        <button
                          type="button"
                          onClick={() => handleRequestTripStep(trip, nextStep)}
                          className="flex-1 sm:flex-none px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                        >
                          Mark {DRIVER_STEP_LABELS[nextStep]} →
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
      </div>

      {/* Start / End Odometer Modal tied to Load Lifecycle */}
      {tripOdoPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-gutter-md"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tripOdoPrompt.trip.bookingCode} · {tripOdoPrompt.trip.vehicleReg}
              </p>
              <h3 className="font-headline text-headline-sm mt-1">
                {tripOdoPrompt.mode === 'start'
                  ? 'Enter Starting Odometer (km)'
                  : 'Enter Ending Odometer (km)'}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {tripOdoPrompt.mode === 'start'
                  ? 'Record your meter reading before starting the load (Dispatch).'
                  : 'Record your final meter reading to complete the load (Delivered).'}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const kmVal = Math.max(0, Number(promptOdoKm || 0));
                if (kmVal <= 0) return;
                setIsUpdatingStep(true);
                try {
                  const lastDuty = driverDutyLogs.find(
                    (d) => d.vehicleReg === tripOdoPrompt.trip.vehicleReg
                  );
                  if (tripOdoPrompt.mode === 'start') {
                    try {
                      if (promptFuelRange) {
                        sessionStorage.setItem(
                          `aarfleet_trip_start_fuel_${tripOdoPrompt.trip.id}`,
                          String(Number(promptFuelRange || 0))
                        );
                      }
                    } catch {
                      // Ignore
                    }
                    await onSubmitDriverOdometer({
                      driverId: driver.id,
                      vehicleReg: tripOdoPrompt.trip.vehicleReg,
                      startKm: kmVal,
                      endKm: kmVal,
                    });
                  } else {
                    const startKm = lastDuty?.startKm ?? kmVal;
                    if (podReceiverName || podReceiverPhone || podPhotoPreview) {
                      try {
                        sessionStorage.setItem(
                          `aarfleet_trip_pod_${tripOdoPrompt.trip.id}`,
                          JSON.stringify({
                            receiverName: podReceiverName,
                            receiverPhone: podReceiverPhone,
                            hasPhoto: Boolean(podPhotoPreview),
                            capturedAt: new Date().toISOString(),
                          })
                        );
                      } catch {
                        // Ignore storage limits
                      }
                    }
                    await onSubmitDriverOdometer({
                      driverId: driver.id,
                      vehicleReg: tripOdoPrompt.trip.vehicleReg,
                      startKm,
                      endKm: Math.max(startKm, kmVal),
                      photoDataUrl: podPhotoPreview,
                    });
                  }
                  await onAdvanceTripStep(
                    tripOdoPrompt.trip.id,
                    tripOdoPrompt.nextStep
                  );
                  setTripOdoPrompt(null);
                } finally {
                  setIsUpdatingStep(false);
                }
              }}
              className="flex flex-col gap-gutter-md"
            >
              <div>
                <label className="block font-label text-label-sm mb-1">
                  {tripOdoPrompt.mode === 'start'
                    ? 'Starting Meter Reading (km)'
                    : 'Ending Meter Reading (km)'}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="e.g. 142500"
                  value={promptOdoKm}
                  onChange={(e) => setPromptOdoKm(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-title-md tabular-nums"
                />
                <div className="mt-3">
                  <label className="block font-label text-label-sm mb-1">
                    {tripOdoPrompt.mode === 'start'
                      ? 'Approx. Fuel at Start (Liters)'
                      : 'Approx. Remaining Fuel (Liters)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    placeholder={tripOdoPrompt.mode === 'start' ? 'e.g. 50' : 'e.g. 15'}
                    value={promptFuelRange}
                    onChange={(e) => setPromptFuelRange(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                  />
                </div>
                {tripOdoPrompt.mode === 'end' && (
                  <div className="mt-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
                    <p className="font-label text-label-sm">
                      POD — Proof of Delivery (Optional)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Receiver Name"
                        value={podReceiverName}
                        onChange={(e) => setPodReceiverName(e.target.value)}
                        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                      />
                      <input
                        type="tel"
                        placeholder="Receiver Phone"
                        value={podReceiverPhone}
                        onChange={(e) => setPodReceiverPhone(e.target.value)}
                        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                      />
                    </div>
                    <label className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60 font-label text-label-sm cursor-pointer hover:bg-light-surface-container">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        photo_camera
                      </span>
                      <span>
                        {podPhotoPreview ? 'POD Photo Attached ✓ (Retake)' : 'Snap / Upload Signed LR Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setPodPhotoPreview(reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    {podPhotoPreview && (
                      <img
                        src={podPhotoPreview}
                        alt="POD Preview"
                        className="w-full max-h-28 object-cover rounded-md border border-light-outline-variant dark:border-dark-outline-variant"
                      />
                    )}
                  </div>
                )}
                {tripOdoPrompt.mode === 'end' && (() => {
                  const lastDuty = driverDutyLogs.find(
                    (d) => d.vehicleReg === tripOdoPrompt.trip.vehicleReg
                  );
                  const startKm = lastDuty?.startKm ?? 0;
                  const dist = Math.max(0, Number(promptOdoKm || 0) - startKm);
                  let startFuel = 0;
                  try {
                    startFuel = Number(
                      sessionStorage.getItem(
                        `aarfleet_trip_start_fuel_${tripOdoPrompt.trip.id}`
                      ) || 0
                    );
                  } catch {
                    startFuel = 0;
                  }
                  const enRouteLiters = driverFuelLogs
                    .filter((f) => f.vehicleReg === tripOdoPrompt.trip.vehicleReg)
                    .reduce((sum, f) => sum + (f.liters || 0), 0);
                  const endFuel = Math.max(0, Number(promptFuelRange || 0));
                  const usedFuel = Math.max(0, startFuel + enRouteLiters - endFuel);
                  const estMileage = usedFuel > 0 ? dist / usedFuel : 0;
                  return startKm > 0 ? (
                    <div className="mt-2 p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high font-body text-[12px] tabular-nums flex flex-col gap-0.5">
                      <span>
                        Start KM: {formatKm(startKm)} · Trip Run: <strong>{formatKm(dist)}</strong>
                      </span>
                      {usedFuel > 0 && (
                        <span>
                          Est. Fuel Used: <strong>{usedFuel.toFixed(1)} L</strong> · Mileage:{' '}
                          <strong>{estMileage.toFixed(2)} km/L</strong>
                        </span>
                      )}
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  disabled={isUpdatingStep}
                  onClick={() => setTripOdoPrompt(null)}
                  className="px-gutter-lg py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStep}
                  className="px-gutter-lg py-gutter-xs rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-60"
                >
                  {isUpdatingStep
                    ? 'Saving...'
                    : tripOdoPrompt.mode === 'start'
                      ? 'Save & Start Trip'
                      : 'Save & Complete Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* En-Route Fuel Fill Modal tied to Active Trip */}
      {enRouteFuelTrip && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-gutter-md"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {enRouteFuelTrip.bookingCode} · {enRouteFuelTrip.vehicleReg}
              </p>
              <h3 className="font-headline text-headline-sm mt-1">
                Log En-Route Fuel Fill
              </h3>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const litersNum = Math.max(1, Number(erLiters || 0));
                const costNum = Math.max(0, Number(erCost || 0));
                const lastDuty = driverDutyLogs.find(
                  (d) => d.vehicleReg === enRouteFuelTrip.vehicleReg
                );
                setIsSavingErFuel(true);
                try {
                  await onSubmitDriverFuel({
                    driverId: driver.id,
                    vehicleReg: enRouteFuelTrip.vehicleReg,
                    liters: litersNum,
                    fuelCost: costNum,
                    odometerKm: lastDuty?.endKm || lastDuty?.startKm || 0,
                    stationName: erStation.trim() || 'Highway Fuel Station',
                  });
                  setEnRouteFuelTrip(null);
                } finally {
                  setIsSavingErFuel(false);
                }
              }}
              className="flex flex-col gap-gutter-md"
            >
              <div className="grid grid-cols-2 gap-gutter-sm">
                <div>
                  <label className="block font-label text-label-sm mb-1">
                    Diesel (Liters)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="e.g. 60"
                    value={erLiters}
                    onChange={(e) => setErLiters(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="e.g. 5600"
                    value={erCost}
                    onChange={(e) => setErCost(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-md tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">
                  Pump / Station Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. HPCL Bypass Bunk"
                  value={erStation}
                  onChange={(e) => setErStation(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-md"
                />
              </div>
              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  disabled={isSavingErFuel}
                  onClick={() => setEnRouteFuelTrip(null)}
                  className="px-gutter-lg py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingErFuel}
                  className="px-gutter-lg py-gutter-xs rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-60"
                >
                  {isSavingErFuel ? 'Saving...' : 'Save Fuel Fill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sticky Mobile-Only Driver Bottom Navigation */}
      <nav
        aria-label="Driver Portal Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs grid grid-cols-3 gap-gutter-xs"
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
