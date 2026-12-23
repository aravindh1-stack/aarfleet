import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CloudOff,
  Fuel,
  Home,
  LogOut,
  Moon,
  Phone,
  Receipt,
  RefreshCw,
  Route,
  Sun,
  Truck,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { formatINR, formatKm } from '../../data/initialData';
import {
  enqueueDriverAction,
  flushDriverQueue,
  getDriverQueue,
} from '../../utils/driverOfflineQueue';
import {
  compressImageFile,
  uploadPodPhotoToStorage,
} from '../../utils/podStorage';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Toast,
  cn,
  getStatusBadgeVariant,
} from '../ui';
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
  onPunchAttendance: (driverId: string, action: 'in' | 'out') => Promise<void> | void;
  onAdvanceTripStep: (tripId: string, nextStep: DriverTripStep) => Promise<void> | void;
  onSubmitDriverOdometer: (payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    photoDataUrl?: string;
  }) => Promise<void> | void;
  onSubmitDriverFuel: (payload: {
    driverId: string;
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    stationName: string;
    receiptPhotoUrl?: string;
  }) => Promise<void> | void;
}

/**
 * Simplified 3-stage stepper for drivers on weak networks:
 * 1. Trip Start (Loading -> Accepted)
 * 2. En Route   (Accepted -> En Route / Reached)
 * 3. Delivered  (En Route / Reached -> Delivered + POD photo)
 */
const SIMPLE_STAGES: Array<{
  id: 'start' | 'enroute' | 'delivered';
  label: string;
  targetStep: DriverTripStep;
}> = [
  { id: 'start', label: 'Trip Start', targetStep: 'Accepted' },
  { id: 'enroute', label: 'En Route', targetStep: 'En Route' },
  { id: 'delivered', label: 'Delivered', targetStep: 'Delivered' },
];

function getSimpleStageIndex(step: DriverTripStep): number {
  if (step === 'Loading') return -1;
  if (step === 'Accepted') return 0;
  if (step === 'En Route' || step === 'Reached') return 1;
  return 2; // Delivered
}

function getNextSimpleAction(
  step: DriverTripStep
): { label: string; targetStep: DriverTripStep } | null {
  if (step === 'Loading') return { label: 'Start Trip', targetStep: 'Accepted' };
  if (step === 'Accepted') return { label: 'Mark En Route', targetStep: 'En Route' };
  if (step === 'En Route' || step === 'Reached') {
    return { label: 'Complete Delivery', targetStep: 'Delivered' };
  }
  return null;
}

const BIG_NUMERIC_CLASS = 'min-h-[52px] text-lg font-semibold tabular-nums';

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

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState<number>(() =>
    getDriverQueue().length
  );
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);
  const [localNotice, setLocalNotice] = useState<{
    variant: 'success' | 'warning' | 'info' | 'error';
    title: string;
    description?: string;
  } | null>(null);

  // Optimistic local trip step overrides while updates are queued offline
  const [optimisticSteps, setOptimisticSteps] = useState<
    Record<string, DriverTripStep>
  >({});

  // Start / Delivery modal state
  const [tripOdoPrompt, setTripOdoPrompt] = useState<{
    trip: BookingTrip;
    nextStep: DriverTripStep;
    mode: 'start' | 'end';
  } | null>(null);
  const [promptOdoKm, setPromptOdoKm] = useState('');
  const [promptFuelRange, setPromptFuelRange] = useState('');
  const [podReceiverName, setPodReceiverName] = useState('');
  const [podReceiverPhone, setPodReceiverPhone] = useState('');
  const [podPhotoPreview, setPodPhotoPreview] = useState<string | undefined>(
    undefined
  );
  const [podPhotoBlob, setPodPhotoBlob] = useState<Blob | null>(null);
  const [podCompressInfo, setPodCompressInfo] = useState<string>('');
  const [isCompressingPod, setIsCompressingPod] = useState(false);
  const [isUpdatingStep, setIsUpdatingStep] = useState(false);

  // En-route fuel fill modal state
  const [enRouteFuelTrip, setEnRouteFuelTrip] = useState<BookingTrip | null>(
    null
  );
  const [erLiters, setErLiters] = useState('');
  const [erCost, setErCost] = useState('');
  const [erStation, setErStation] = useState('');
  const [isSavingErFuel, setIsSavingErFuel] = useState(false);

  // Dedicated route form state (/driver/odometer, /driver/fuel)
  const [startKm, setStartKm] = useState(String(latestDuty?.startKm ?? 0));
  const [endKm, setEndKm] = useState(String(latestDuty?.endKm ?? 0));
  const [odoPhotoPreview, setOdoPhotoPreview] = useState<string | undefined>(
    undefined
  );
  const [odoPhotoInfo, setOdoPhotoInfo] = useState('');

  const [fuelLiters, setFuelLiters] = useState('');
  const [fuelCost, setFuelCost] = useState('');
  const [fuelOdo, setFuelOdo] = useState(String(latestDuty?.endKm ?? 0));
  const [stationName, setStationName] = useState('');
  const [fuelReceiptPreview, setFuelReceiptPreview] = useState<
    string | undefined
  >(undefined);
  const [fuelReceiptBlob, setFuelReceiptBlob] = useState<Blob | null>(null);
  const [fuelReceiptInfo, setFuelReceiptInfo] = useState('');

  useEffect(() => {
    if (latestDuty) {
      setStartKm(String(latestDuty.startKm));
      setEndKm(String(latestDuty.endKm));
      setFuelOdo(String(latestDuty.endKm));
    }
  }, [latestDuty]);

  const syncPendingQueue = useCallback(async () => {
    if (isSyncingQueue || getDriverQueue().length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    setIsSyncingQueue(true);
    try {
      const result = await flushDriverQueue({
        onAdvanceTripStep,
        onSubmitDriverOdometer,
        onSubmitDriverFuel,
        onPunchAttendance,
      });
      setQueuedCount(result.remainingCount);
      if (result.syncedCount > 0) {
        setOptimisticSteps({});
        setLocalNotice({
          variant: 'success',
          title: `Synced ${result.syncedCount} queued update${
            result.syncedCount === 1 ? '' : 's'
          }`,
          description:
            result.remainingCount > 0
              ? `${result.remainingCount} item(s) still waiting for signal.`
              : 'All offline updates are now synced with the office.',
        });
      }
    } finally {
      setIsSyncingQueue(false);
    }
  }, [
    isSyncingQueue,
    onAdvanceTripStep,
    onSubmitDriverOdometer,
    onSubmitDriverFuel,
    onPunchAttendance,
  ]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncPendingQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (navigator.onLine && getDriverQueue().length > 0) {
      void syncPendingQueue();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncPendingQueue]);

  // Helper that sends immediately when online, or queues locally with "Saved, will sync"
  const runOrQueue = async (
    action: Parameters<typeof enqueueDriverAction>[0],
    exec: () => Promise<void> | void
  ): Promise<'synced' | 'queued'> => {
    if (!isOnline) {
      enqueueDriverAction(action);
      setQueuedCount(getDriverQueue().length);
      setLocalNotice({
        variant: 'warning',
        title: 'Saved, will sync',
        description:
          'No network right now. Your update is safely stored on this phone and will sync automatically when back online.',
      });
      return 'queued';
    }

    try {
      await exec();
      return 'synced';
    } catch {
      enqueueDriverAction(action);
      setQueuedCount(getDriverQueue().length);
      setLocalNotice({
        variant: 'warning',
        title: 'Saved, will sync',
        description:
          'Weak connection detected. Your update was queued locally and will retry automatically.',
      });
      return 'queued';
    }
  };

  const handleCompressedPhoto = async (
    file: File | undefined,
    setPreview: (url: string | undefined) => void,
    setBlob: ((blob: Blob | null) => void) | null,
    setInfo: (text: string) => void,
    setLoading?: (val: boolean) => void
  ) => {
    if (!file) return;
    setLoading?.(true);
    try {
      const compressed = await compressImageFile(file, 1280, 0.72);
      setPreview(compressed.dataUrl);
      setBlob?.(compressed.blob);
      setInfo(
        `Compressed: ${compressed.compressedKb} KB (was ${compressed.originalKb} KB)`
      );
    } catch {
      setInfo('Could not compress image. Please try again.');
    } finally {
      setLoading?.(false);
    }
  };

  const handleRequestTripStep = (trip: BookingTrip, nextStep: DriverTripStep) => {
    if (nextStep === 'Accepted') {
      const lastEnd = driverDutyLogs.find(
        (d) => d.vehicleReg === trip.vehicleReg
      )?.endKm;
      setPromptOdoKm(lastEnd ? String(lastEnd) : '');
      setPromptFuelRange('');
      setTripOdoPrompt({ trip, nextStep, mode: 'start' });
      return;
    }
    if (nextStep === 'Delivered') {
      const lastDuty = driverDutyLogs.find(
        (d) => d.vehicleReg === trip.vehicleReg
      );
      setPromptOdoKm(lastDuty ? String(lastDuty.endKm) : '');
      setPromptFuelRange('');
      setPodReceiverName('');
      setPodReceiverPhone('');
      setPodPhotoPreview(undefined);
      setPodPhotoBlob(null);
      setPodCompressInfo('');
      setTripOdoPrompt({ trip, nextStep, mode: 'end' });
      return;
    }
    setOptimisticSteps((prev) => ({ ...prev, [trip.id]: nextStep }));
    void runOrQueue(
      { kind: 'trip-step', payload: { tripId: trip.id, nextStep } },
      () => onAdvanceTripStep(trip.id, nextStep)
    );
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

  const navItems: Array<{
    path: DriverPortalRoute;
    icon: React.ReactNode;
    label: string;
  }> = [
    { path: '/driver/home', icon: <Home className="h-5 w-5" />, label: 'Home' },
    { path: '/driver/trips', icon: <Route className="h-5 w-5" />, label: 'Trips' },
    {
      path: '/driver/bills',
      icon: <Receipt className="h-5 w-5" />,
      label: 'Bills',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:sticky top-0 left-0 h-screen w-64 shrink-0 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex-col justify-between p-4">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5 px-1">
            <BrandLogo className="h-8 w-auto object-contain shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-base leading-tight truncate">
                AarFleet
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Driver Portal
              </p>
            </div>
          </div>

          <nav aria-label="Driver Desktop Navigation" className="space-y-1">
            {navItems.map((item) => {
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigateDriver(item.path)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 min-h-[44px] rounded-ds text-sm font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-primary-600 text-white dark:bg-primary-500 dark:text-neutral-950'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
          <p className="text-sm font-semibold truncate">{driver.name}</p>
          <p className="font-mono text-xs text-neutral-500 dark:text-neutral-400 truncate">
            {driver.username} · {driver.assignedVehicle}
          </p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Lightweight Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 lg:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <BrandLogo className="h-7 w-auto object-contain shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-base leading-tight truncate">
                {navItems.find((i) => i.path === route)?.label || 'Driver Home'}
              </p>
              <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {driver.assignedVehicle} · {company.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {queuedCount > 0 && (
              <Badge variant="warning" size="sm" dot>
                {queuedCount} queued
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="min-h-[40px] h-10 w-10 px-0"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onLogout}
              aria-label="Sign out"
              leftIcon={<LogOut className="h-4 w-4" />}
              className="min-h-[40px]"
            >
              <span className="hidden sm:inline">Out</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 space-y-5">
          {/* Network / Offline Queue Banner */}
          {(!isOnline || queuedCount > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-ds border border-warning-border dark:border-amber-800/70 bg-warning-soft dark:bg-amber-950/60 px-4 py-3 text-sm text-warning-text dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <CloudOff className="h-4 w-4 shrink-0" />
                <span>
                  {!isOnline
                    ? 'Offline mode — updates are saved and will sync automatically.'
                    : `${queuedCount} update(s) saved locally, ready to sync.`}
                </span>
              </div>
              {isOnline && queuedCount > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={isSyncingQueue}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                  onClick={() => void syncPendingQueue()}
                >
                  Sync Now
                </Button>
              )}
            </div>
          )}

          {localNotice && (
            <Toast
              variant={localNotice.variant}
              title={localNotice.title}
              description={localNotice.description}
              onDismiss={() => setLocalNotice(null)}
              className="max-w-none"
            />
          )}

          {/* ROUTE 1: /driver/home */}
          {route === '/driver/home' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardDescription>Assigned Vehicle</CardDescription>
                      <CardTitle className="font-mono text-xl mt-0.5">
                        {driver.assignedVehicle}
                      </CardTitle>
                    </div>
                    <Badge variant="success" dot>
                      {driver.username}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-neutral-500 dark:text-neutral-400">
                  HMV License:{' '}
                  <span className="font-mono text-neutral-800 dark:text-neutral-200">
                    {driver.licenseNumber}
                  </span>{' '}
                  · {driver.corridorOrHub}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Shift Attendance</CardTitle>
                      <CardDescription>
                        {driverAttendance?.checkIn || '—'} in ·{' '}
                        {driverAttendance?.checkOut || '—'} out
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        driverAttendance?.status
                          ? getStatusBadgeVariant(driverAttendance.status)
                          : 'neutral'
                      }
                      dot
                    >
                      {driverAttendance?.status || 'Not Punched'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-2">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={Boolean(isCheckedIn)}
                    onClick={() =>
                      void runOrQueue(
                        {
                          kind: 'attendance',
                          payload: { driverId: driver.id, action: 'in' },
                        },
                        () => onPunchAttendance(driver.id, 'in')
                      )
                    }
                  >
                    {isCheckedIn ? 'Checked In' : 'Check In'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    disabled={!isCheckedIn || Boolean(isCheckedOut)}
                    onClick={() =>
                      void runOrQueue(
                        {
                          kind: 'attendance',
                          payload: { driverId: driver.id, action: 'out' },
                        },
                        () => onPunchAttendance(driver.id, 'out')
                      )
                    }
                  >
                    {isCheckedOut ? 'Checked Out' : 'Check Out'}
                  </Button>
                </CardContent>
              </Card>

              {activeTrip ? (
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                        {activeTrip.bookingCode}
                      </span>
                      <Badge
                        variant={getStatusBadgeVariant(
                          optimisticSteps[activeTrip.id] ?? activeTrip.driverStep
                        )}
                        dot
                      >
                        {optimisticSteps[activeTrip.id] ?? activeTrip.driverStep}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg">
                      {activeTrip.origin} → {activeTrip.destination}
                    </CardTitle>
                    <CardDescription>
                      {activeTrip.consignee} · ETA {activeTrip.eta} ·{' '}
                      {activeTrip.distanceKm} km
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Quick Trip Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        onClick={() => onNavigateDriver('/driver/trips')}
                      >
                        Open Trip Controls
                      </Button>
                      <Button
                        variant="secondary"
                        size="lg"
                        fullWidth
                        leftIcon={<Fuel className="h-4 w-4" />}
                        onClick={() => {
                          setErLiters('');
                          setErCost('');
                          setErStation('');
                          setEnRouteFuelTrip(activeTrip);
                        }}
                      >
                        Log Fuel Fill
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="lg:col-span-2" padded={false}>
                  <EmptyState
                    icon={<Truck className="h-5 w-5" />}
                    title="No active trip assigned"
                    description={`Check with ${company.hub_city || 'office'} dispatch for your next load.`}
                  />
                </Card>
              )}
            </div>
          )}

          {/* ROUTE 2: /driver/trips (Lightweight 3-Stage Stepper) */}
          {route === '/driver/trips' && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold tracking-tight">Assigned Trips</h1>

              {driverTrips.length === 0 ? (
                <Card padded={false}>
                  <EmptyState
                    icon={<Route className="h-5 w-5" />}
                    title="No trips assigned"
                    description={`No active loads assigned to ${driver.name}.`}
                  />
                </Card>
              ) : (
                driverTrips.map((trip) => {
                  const effectiveStep =
                    optimisticSteps[trip.id] ?? trip.driverStep;
                  const stageIdx = getSimpleStageIndex(effectiveStep);
                  const nextAction = getNextSimpleAction(effectiveStep);

                  return (
                    <Card key={trip.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                            {trip.bookingCode} · {trip.vehicleReg}
                          </span>
                          <Badge
                            variant={getStatusBadgeVariant(effectiveStep)}
                            dot
                          >
                            {effectiveStep}
                          </Badge>
                        </div>
                        <CardTitle className="text-lg">
                          {trip.origin} → {trip.destination}
                        </CardTitle>
                        <CardDescription>
                          {trip.consignee} · {trip.distanceKm} km · ETA {trip.eta}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-5">
                        {/* 3-Stage Progress Stepper: Trip Start -> En Route -> Delivered */}
                        <ol
                          aria-label="Trip progress"
                          className="grid grid-cols-3 gap-2"
                        >
                          {SIMPLE_STAGES.map((stage, idx) => {
                            const completed = stageIdx >= idx;
                            const isCurrent = stageIdx === idx;
                            return (
                              <li
                                key={stage.id}
                                className={cn(
                                  'flex flex-col items-center gap-1.5 rounded-ds border p-2.5 text-center transition-colors',
                                  completed
                                    ? 'border-primary-600 bg-primary-50 text-primary-800 dark:border-primary-500 dark:bg-primary-950/60 dark:text-primary-300'
                                    : 'border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-800/40 dark:text-neutral-400'
                                )}
                              >
                                <span
                                  className={cn(
                                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                                    completed
                                      ? 'bg-primary-600 text-white dark:bg-primary-500 dark:text-neutral-950'
                                      : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300',
                                    isCurrent && 'ring-2 ring-primary-500/30'
                                  )}
                                >
                                  {completed ? (
                                    <Check className="h-4 w-4" />
                                  ) : (
                                    idx + 1
                                  )}
                                </span>
                                <span className="text-xs font-semibold">
                                  {stage.label}
                                </span>
                              </li>
                            );
                          })}
                        </ol>

                        {/* Large action controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {nextAction ? (
                            <Button
                              variant="primary"
                              size="lg"
                              fullWidth
                              onClick={() =>
                                handleRequestTripStep(trip, nextAction.targetStep)
                              }
                            >
                              {nextAction.label}
                            </Button>
                          ) : (
                            <div className="flex items-center justify-center min-h-[48px]">
                              <Badge variant="success" dot>
                                Trip Completed
                              </Badge>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2">
                            <a
                              href={`tel:${trip.dispatchPhone}`}
                              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-ds border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                            >
                              <Phone className="h-4 w-4" />
                              <span>Call</span>
                            </a>
                            {effectiveStep !== 'Delivered' && (
                              <Button
                                variant="secondary"
                                size="lg"
                                fullWidth
                                leftIcon={<Fuel className="h-4 w-4" />}
                                onClick={() => {
                                  setErLiters('');
                                  setErCost('');
                                  setErStation('');
                                  setEnRouteFuelTrip(trip);
                                }}
                              >
                                Fuel
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {/* ROUTE 3: /driver/odometer */}
          {route === '/driver/odometer' && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold tracking-tight">Odometer Entry</h1>
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const payload = {
                      driverId: driver.id,
                      vehicleReg: driver.assignedVehicle,
                      startKm: Number(startKm || 0),
                      endKm: Number(endKm || 0),
                      photoDataUrl: odoPhotoPreview,
                    };
                    const outcome = await runOrQueue(
                      { kind: 'odometer', payload },
                      () => onSubmitDriverOdometer(payload)
                    );
                    if (outcome === 'synced') {
                      setLocalNotice({
                        variant: 'success',
                        title: 'Odometer synced',
                        description: 'Reading saved to office duty logs.',
                      });
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Start KM"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      required
                      value={startKm}
                      onChange={(e) => setStartKm(e.target.value)}
                      className={BIG_NUMERIC_CLASS}
                    />
                    <Input
                      label="End KM"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      required
                      value={endKm}
                      onChange={(e) => setEndKm(e.target.value)}
                      className={BIG_NUMERIC_CLASS}
                    />
                  </div>

                  <div className="rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 px-4 py-3 flex items-center justify-between">
                    <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                      Distance
                    </span>
                    <span className="text-xl font-bold tabular-nums">
                      {formatKm(calculatedDistance)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-ds border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 px-4 text-sm font-semibold cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <Camera className="h-4 w-4" />
                      <span>
                        {odoPhotoPreview ? 'Retake Meter Photo' : 'Snap Meter Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) =>
                          void handleCompressedPhoto(
                            e.target.files?.[0],
                            setOdoPhotoPreview,
                            null,
                            setOdoPhotoInfo
                          )
                        }
                      />
                    </label>
                    {odoPhotoInfo && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {odoPhotoInfo}
                      </p>
                    )}
                  </div>

                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    Save Odometer
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {/* ROUTE 4: /driver/fuel */}
          {route === '/driver/fuel' && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold tracking-tight">Log Diesel Fill</h1>
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    let receiptUrl = fuelReceiptPreview;
                    if (isOnline && fuelReceiptBlob) {
                      try {
                        receiptUrl = await uploadPodPhotoToStorage({
                          blob: fuelReceiptBlob,
                          companyId: company.company_id,
                          tripId: activeTrip?.id || 'general',
                          prefix: 'fuel',
                        });
                      } catch {
                        // Keep compressed local preview fallback
                      }
                    }
                    const payload = {
                      driverId: driver.id,
                      vehicleReg: driver.assignedVehicle,
                      liters: Math.max(1, Number(fuelLiters || 0)),
                      fuelCost: Math.max(0, Number(fuelCost || 0)),
                      odometerKm: Math.max(0, Number(fuelOdo || 0)),
                      stationName: stationName.trim() || 'Highway Diesel Bunk',
                      receiptPhotoUrl: receiptUrl,
                    };
                    const outcome = await runOrQueue(
                      { kind: 'fuel', payload },
                      () => onSubmitDriverFuel(payload)
                    );
                    if (outcome === 'synced') {
                      setLocalNotice({
                        variant: 'success',
                        title: 'Fuel entry synced',
                        description: 'Diesel fill recorded with the office.',
                      });
                    }
                    setFuelLiters('');
                    setFuelCost('');
                    setFuelReceiptPreview(undefined);
                    setFuelReceiptBlob(null);
                    setFuelReceiptInfo('');
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Liters Filled"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min={1}
                      required
                      placeholder="e.g. 95"
                      value={fuelLiters}
                      onChange={(e) => setFuelLiters(e.target.value)}
                      className={BIG_NUMERIC_CLASS}
                    />
                    <Input
                      label="Total Cost (₹)"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      required
                      placeholder="e.g. 8978"
                      value={fuelCost}
                      onChange={(e) => setFuelCost(e.target.value)}
                      className={BIG_NUMERIC_CLASS}
                    />
                    <Input
                      label="Odometer (km)"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      required
                      value={fuelOdo}
                      onChange={(e) => setFuelOdo(e.target.value)}
                      className={BIG_NUMERIC_CLASS}
                    />
                    <Input
                      label="Station Name"
                      placeholder="e.g. Ulundurpet HPCL"
                      value={stationName}
                      onChange={(e) => setStationName(e.target.value)}
                      className="min-h-[52px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-ds border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 px-4 text-sm font-semibold cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <Camera className="h-4 w-4" />
                      <span>
                        {fuelReceiptPreview
                          ? 'Retake Receipt Photo'
                          : 'Snap Receipt Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) =>
                          void handleCompressedPhoto(
                            e.target.files?.[0],
                            setFuelReceiptPreview,
                            setFuelReceiptBlob,
                            setFuelReceiptInfo
                          )
                        }
                      />
                    </label>
                    {fuelReceiptInfo && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {fuelReceiptInfo}
                      </p>
                    )}
                  </div>

                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    Save Fuel Entry
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {/* ROUTE 5: /driver/bills */}
          {route === '/driver/bills' && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold tracking-tight">
                Freight Balance &amp; Batta
              </h1>

              {driverTrips.length === 0 ? (
                <Card padded={false}>
                  <EmptyState
                    icon={<Receipt className="h-5 w-5" />}
                    title="No bills yet"
                    description="Completed and active trip balances appear here."
                  />
                </Card>
              ) : (
                driverTrips.map((trip) => {
                  const balanceToCollect = Math.max(
                    0,
                    trip.totalPayable - trip.advancePaid
                  );
                  return (
                    <Card key={trip.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                            {trip.bookingCode}
                          </span>
                          <Badge
                            variant={getStatusBadgeVariant(trip.battaStatus)}
                            dot
                          >
                            Batta {trip.battaStatus}
                          </Badge>
                        </div>
                        <CardTitle>
                          {trip.origin} → {trip.destination}
                        </CardTitle>
                        <CardDescription>{trip.consignee}</CardDescription>
                      </CardHeader>
                      <CardContent className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        <div>
                          <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                            Balance to Collect
                          </span>
                          <span className="text-lg font-bold tabular-nums">
                            {formatINR(balanceToCollect)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                            Personal Batta
                          </span>
                          <span className="text-lg font-bold tabular-nums text-primary-700 dark:text-primary-400">
                            {formatINR(trip.driverBatta)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}
        </main>
      </div>

      {/* Trip Start / Delivery Modal (Large Numeric Keypad + Compressed POD Photo Upload) */}
      <Modal
        open={Boolean(tripOdoPrompt)}
        onClose={() => !isUpdatingStep && setTripOdoPrompt(null)}
        title={
          tripOdoPrompt?.mode === 'start'
            ? 'Start Trip — Meter Reading'
            : 'Complete Delivery — POD'
        }
        description={
          tripOdoPrompt
            ? `${tripOdoPrompt.trip.bookingCode} · ${tripOdoPrompt.trip.vehicleReg}`
            : undefined
        }
      >
        {tripOdoPrompt && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const kmVal = Math.max(0, Number(promptOdoKm || 0));
              if (kmVal <= 0) return;
              setIsUpdatingStep(true);
              try {
                let uploadedPodUrl = podPhotoPreview;
                if (
                  tripOdoPrompt.mode === 'end' &&
                  isOnline &&
                  podPhotoBlob
                ) {
                  try {
                    uploadedPodUrl = await uploadPodPhotoToStorage({
                      blob: podPhotoBlob,
                      companyId: company.company_id,
                      tripId: tripOdoPrompt.trip.id,
                      prefix: 'pod',
                    });
                  } catch {
                    // Fallback gracefully to compressed preview URL
                  }
                }

                const lastDuty = driverDutyLogs.find(
                  (d) => d.vehicleReg === tripOdoPrompt.trip.vehicleReg
                );
                const startKmVal =
                  tripOdoPrompt.mode === 'start'
                    ? kmVal
                    : lastDuty?.startKm ?? kmVal;
                const endKmVal =
                  tripOdoPrompt.mode === 'start'
                    ? kmVal
                    : Math.max(startKmVal, kmVal);

                const odoPayload = {
                  driverId: driver.id,
                  vehicleReg: tripOdoPrompt.trip.vehicleReg,
                  startKm: startKmVal,
                  endKm: endKmVal,
                  photoDataUrl:
                    tripOdoPrompt.mode === 'end' ? uploadedPodUrl : undefined,
                };

                await runOrQueue({ kind: 'odometer', payload: odoPayload }, () =>
                  onSubmitDriverOdometer(odoPayload)
                );

                setOptimisticSteps((prev) => ({
                  ...prev,
                  [tripOdoPrompt.trip.id]: tripOdoPrompt.nextStep,
                }));

                const stepRes = await runOrQueue(
                  {
                    kind: 'trip-step',
                    payload: {
                      tripId: tripOdoPrompt.trip.id,
                      nextStep: tripOdoPrompt.nextStep,
                    },
                  },
                  () =>
                    onAdvanceTripStep(
                      tripOdoPrompt.trip.id,
                      tripOdoPrompt.nextStep
                    )
                );

                if (stepRes === 'synced') {
                  setLocalNotice({
                    variant: 'success',
                    title:
                      tripOdoPrompt.mode === 'start'
                        ? 'Trip started'
                        : 'Delivery completed',
                    description:
                      tripOdoPrompt.mode === 'end' && uploadedPodUrl
                        ? 'Compressed POD photo uploaded to storage.'
                        : 'Status synced with office.',
                  });
                }

                setTripOdoPrompt(null);
              } finally {
                setIsUpdatingStep(false);
              }
            }}
            className="space-y-4"
          >
            <Input
              label={
                tripOdoPrompt.mode === 'start'
                  ? 'Starting Meter Reading (km)'
                  : 'Ending Meter Reading (km)'
              }
              type="number"
              inputMode="numeric"
              min={1}
              required
              placeholder="e.g. 142500"
              value={promptOdoKm}
              onChange={(e) => setPromptOdoKm(e.target.value)}
              className={BIG_NUMERIC_CLASS}
            />

            <Input
              label={
                tripOdoPrompt.mode === 'start'
                  ? 'Approx. Fuel at Start (Liters)'
                  : 'Remaining Fuel (Liters)'
              }
              type="number"
              inputMode="decimal"
              step="0.5"
              min={0}
              placeholder={tripOdoPrompt.mode === 'start' ? 'e.g. 50' : 'e.g. 15'}
              value={promptFuelRange}
              onChange={(e) => setPromptFuelRange(e.target.value)}
              className={BIG_NUMERIC_CLASS}
            />

            {tripOdoPrompt.mode === 'end' && (
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
                <p className="text-sm font-semibold">
                  POD — Proof of Delivery (Optional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Receiver Name"
                    placeholder="Full name"
                    value={podReceiverName}
                    onChange={(e) => setPodReceiverName(e.target.value)}
                  />
                  <Input
                    label="Receiver Phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="10-digit mobile"
                    value={podReceiverPhone}
                    onChange={(e) => setPodReceiverPhone(e.target.value)}
                  />
                </div>

                <label className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-ds border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 px-4 text-sm font-semibold cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800">
                  <Camera className="h-4 w-4" />
                  <span>
                    {isCompressingPod
                      ? 'Compressing photo...'
                      : podPhotoPreview
                        ? 'POD Attached ✓ (Retake)'
                        : 'Snap Signed LR / POD Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) =>
                      void handleCompressedPhoto(
                        e.target.files?.[0],
                        setPodPhotoPreview,
                        setPodPhotoBlob,
                        setPodCompressInfo,
                        setIsCompressingPod
                      )
                    }
                  />
                </label>

                {podCompressInfo && (
                  <p className="text-xs text-primary-700 dark:text-primary-400 font-medium">
                    {podCompressInfo}
                  </p>
                )}

                {podPhotoPreview && (
                  <img
                    src={podPhotoPreview}
                    alt="Compressed POD preview"
                    className="w-full max-h-36 object-cover rounded-ds border border-neutral-200 dark:border-neutral-800"
                  />
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                disabled={isUpdatingStep}
                onClick={() => setTripOdoPrompt(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isUpdatingStep}
              >
                {tripOdoPrompt.mode === 'start'
                  ? 'Save & Start Trip'
                  : 'Save & Complete'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* En-Route Fuel Fill Modal (Large Numeric Keypad + Offline Queue) */}
      <Modal
        open={Boolean(enRouteFuelTrip)}
        onClose={() => !isSavingErFuel && setEnRouteFuelTrip(null)}
        title="Log Fuel Fill"
        description={
          enRouteFuelTrip
            ? `${enRouteFuelTrip.bookingCode} · ${enRouteFuelTrip.vehicleReg}`
            : undefined
        }
      >
        {enRouteFuelTrip && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const lastDuty = driverDutyLogs.find(
                (d) => d.vehicleReg === enRouteFuelTrip.vehicleReg
              );
              const payload = {
                driverId: driver.id,
                vehicleReg: enRouteFuelTrip.vehicleReg,
                liters: Math.max(1, Number(erLiters || 0)),
                fuelCost: Math.max(0, Number(erCost || 0)),
                odometerKm: lastDuty?.endKm || lastDuty?.startKm || 0,
                stationName: erStation.trim() || 'Highway Fuel Station',
              };
              setIsSavingErFuel(true);
              try {
                const outcome = await runOrQueue(
                  { kind: 'fuel', payload },
                  () => onSubmitDriverFuel(payload)
                );
                if (outcome === 'synced') {
                  setLocalNotice({
                    variant: 'success',
                    title: 'Fuel fill saved',
                    description: 'Synced with office fuel logs.',
                  });
                }
                setEnRouteFuelTrip(null);
              } finally {
                setIsSavingErFuel(false);
              }
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Diesel (Liters)"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={1}
                required
                placeholder="60"
                value={erLiters}
                onChange={(e) => setErLiters(e.target.value)}
                className={BIG_NUMERIC_CLASS}
              />
              <Input
                label="Amount (₹)"
                type="number"
                inputMode="numeric"
                min={1}
                required
                placeholder="5600"
                value={erCost}
                onChange={(e) => setErCost(e.target.value)}
                className={BIG_NUMERIC_CLASS}
              />
            </div>

            <Input
              label="Pump / Station Name"
              placeholder="e.g. HPCL Bypass Bunk"
              value={erStation}
              onChange={(e) => setErStation(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                disabled={isSavingErFuel}
                onClick={() => setEnRouteFuelTrip(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSavingErFuel}
              >
                Save Fuel Fill
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Sticky Mobile-Only Driver Bottom Navigation */}
      <nav
        aria-label="Driver Portal Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-2 py-1.5 grid grid-cols-3 gap-1"
      >
        {navItems.map((item) => {
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigateDriver(item.path)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1.5 rounded-ds text-[11px] font-semibold transition-colors cursor-pointer',
                active
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                  : 'text-neutral-500 dark:text-neutral-400'
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
