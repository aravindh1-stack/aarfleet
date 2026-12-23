import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import {
  DESTINATION_HUBS,
  ORIGIN_HUBS,
  formatINR,
} from '../../data/initialData';
import {
  buildCustomerWhatsAppUrl,
  printLrBiltyPdf,
} from '../../utils/printLrBiltyPdf';
import type {
  BookingTrip,
  CompanyWorkspace,
  Driver,
  HubItem,
  Vehicle,
} from '../../types/fleet';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  Toast,
} from '../ui';

export interface CreateBookingPayload {
  origin: string;
  destination: string;
  tripStartDate: string;
  expectedReturnDate: string;
  estimatedKm: number;
  vehicleReg: string;
  vehicleType: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  consignee: string;
  gstin: string;
  baseFreight: number;
  fastagToll: number;
  advancePaid: number;
  driverBatta: number;
  gstType: 'intra' | 'inter';
}

interface NewLoadBookingFormProps {
  trips: BookingTrip[];
  vehicles: Vehicle[];
  drivers: Driver[];
  hubs: HubItem[];
  company?: CompanyWorkspace;
  prefillDraft?: {
    consignee: string;
    baseFreight: number;
  } | null;
  onNavigateOffice: (path: string) => void;
  onCreateBooking: (payload: CreateBookingPayload) => Promise<BookingTrip | void>;
}

interface FieldErrors {
  consignee?: string;
  origin?: string;
  destination?: string;
  vehicleReg?: string;
  driverId?: string;
  baseFreight?: string;
}

export const NewLoadBookingForm: React.FC<NewLoadBookingFormProps> = ({
  trips,
  vehicles,
  drivers,
  hubs,
  company,
  prefillDraft,
  onNavigateOffice,
  onCreateBooking,
}) => {
  const hubOptions = useMemo(
    () =>
      hubs.length > 0
        ? hubs.map((h) => `${h.name} (${h.city})`)
        : ORIGIN_HUBS,
    [hubs]
  );

  const destinationHubOptions = useMemo(
    () => (hubs.length > 0 ? hubOptions : DESTINATION_HUBS),
    [hubs.length, hubOptions]
  );

  const uniqueCustomers = useMemo(() => {
    const map = new Map<string, { name: string; gstin: string }>();
    for (const t of trips) {
      const name = t.consignee?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { name, gstin: t.gstin || '' });
      }
    }
    return Array.from(map.values());
  }, [trips]);

  const todayStr = new Date().toISOString().slice(0, 10);

  // 5 required fields
  const [consignee, setConsignee] = useState('');
  const [origin, setOrigin] = useState(hubOptions[0] || '');
  const [destinationMode, setDestinationMode] = useState<'address' | 'hub'>('address');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [destinationHub, setDestinationHub] = useState(destinationHubOptions[0] || '');
  const [vehicleReg, setVehicleReg] = useState('');
  const [driverId, setDriverId] = useState('');
  const [baseFreight, setBaseFreight] = useState<string>('');

  // "More details" optional/advanced fields (all existing DB fields preserved)
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [tripStartDate, setTripStartDate] = useState(todayStr);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [estimatedKm, setEstimatedKm] = useState<string>('0');
  const [fastagToll, setFastagToll] = useState<string>('0');
  const [advancePaid, setAdvancePaid] = useState<string>('0');
  const [driverBatta, setDriverBatta] = useState<string>('0');
  const [gstin, setGstin] = useState('');
  const [gstType, setGstType] = useState<'intra' | 'inter'>('intra');

  // UI states
  const [quickFillValue, setQuickFillValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdTrip, setCreatedTrip] = useState<BookingTrip | null>(null);

  useEffect(() => {
    if (hubOptions.length > 0 && !hubOptions.includes(origin)) {
      setOrigin(hubOptions[0]);
    }
  }, [hubOptions, origin]);

  useEffect(() => {
    if (
      destinationHubOptions.length > 0 &&
      !destinationHubOptions.includes(destinationHub)
    ) {
      setDestinationHub(destinationHubOptions[0]);
    }
  }, [destinationHubOptions, destinationHub]);

  useEffect(() => {
    if (prefillDraft) {
      setConsignee(prefillDraft.consignee);
      setBaseFreight(
        prefillDraft.baseFreight > 0 ? String(prefillDraft.baseFreight) : ''
      );
    }
  }, [prefillDraft]);

  const getVehicleAvailability = (reg: string, startDate: string) => {
    const activeTrip = trips.find(
      (t) => t.vehicleReg === reg && t.status !== 'Delivered'
    );
    if (!activeTrip) {
      return { available: true, note: 'Available' };
    }
    if (
      activeTrip.expectedReturnDate &&
      startDate &&
      startDate > activeTrip.expectedReturnDate
    ) {
      return {
        available: true,
        note: `Free after ${activeTrip.expectedReturnDate} (On trip now)`,
      };
    }
    return {
      available: false,
      note: activeTrip.expectedReturnDate
        ? `On Trip until ${activeTrip.expectedReturnDate}`
        : `On Active Trip (${activeTrip.bookingCode})`,
    };
  };

  const getDriverAvailability = (drvId: string, startDate: string) => {
    const activeTrip = trips.find(
      (t) => t.driverId === drvId && t.status !== 'Delivered'
    );
    if (!activeTrip) {
      return { available: true, note: 'Available' };
    }
    if (
      activeTrip.expectedReturnDate &&
      startDate &&
      startDate > activeTrip.expectedReturnDate
    ) {
      return {
        available: true,
        note: `Free after ${activeTrip.expectedReturnDate} (On duty now)`,
      };
    }
    return {
      available: false,
      note: activeTrip.expectedReturnDate
        ? `On Duty until ${activeTrip.expectedReturnDate}`
        : `On Active Trip (${activeTrip.bookingCode})`,
    };
  };

  useEffect(() => {
    const nonGrounded = vehicles.filter((v) => v.status !== 'Grounded');
    const currentAvail = vehicleReg
      ? getVehicleAvailability(vehicleReg, tripStartDate).available
      : false;
    if (!currentAvail) {
      const firstAvail = nonGrounded.find(
        (v) => getVehicleAvailability(v.regNumber, tripStartDate).available
      );
      setVehicleReg(firstAvail?.regNumber || '');
    }
  }, [vehicles, trips, tripStartDate]);

  useEffect(() => {
    const currentAvail = driverId
      ? getDriverAvailability(driverId, tripStartDate).available
      : false;
    if (!currentAvail) {
      const firstAvail = drivers.find(
        (d) =>
          d.accountStatus === 'Active' &&
          getDriverAvailability(d.id, tripStartDate).available
      );
      setDriverId(firstAvail?.id || '');
    }
  }, [drivers, trips, tripStartDate]);

  const cgstEnabled = company?.cgst_enabled ?? true;
  const sgstEnabled = company?.sgst_enabled ?? true;
  const igstEnabled = company?.igst_enabled ?? true;
  const cgstRate = cgstEnabled ? (company?.cgst_rate ?? 6) : 0;
  const sgstRate = sgstEnabled ? (company?.sgst_rate ?? 6) : 0;
  const igstRate = igstEnabled ? (company?.igst_rate ?? 12) : 0;
  const hasIntra = cgstEnabled || sgstEnabled;
  const hasInter = igstEnabled;
  const hasAnyGst = hasIntra || hasInter;
  const intraRate = cgstRate + sgstRate;

  useEffect(() => {
    if (hasIntra && !hasInter) setGstType('intra');
    else if (!hasIntra && hasInter) setGstType('inter');
  }, [hasIntra, hasInter]);

  const baseFreightNum = Math.max(0, Number(baseFreight) || 0);
  const fastagTollNum = Math.max(0, Number(fastagToll) || 0);
  const advancePaidNum = Math.max(0, Number(advancePaid) || 0);
  const driverBattaNum = Math.max(0, Number(driverBatta) || 0);
  const estimatedKmNum = Math.max(0, Number(estimatedKm) || 0);

  const appliedGstRate = !hasAnyGst
    ? 0
    : gstType === 'intra'
      ? intraRate
      : igstRate;
  const gstAmount = Math.round(((baseFreightNum + fastagTollNum) * appliedGstRate) / 100);
  const totalPayable = baseFreightNum + fastagTollNum + gstAmount;

  const extraDetailsCount = useMemo(() => {
    let count = 0;
    if (destinationMode === 'hub') count += 1;
    if (advancePaidNum > 0) count += 1;
    if (driverBattaNum > 0) count += 1;
    if (fastagTollNum > 0) count += 1;
    if (estimatedKmNum > 0) count += 1;
    if (expectedReturnDate) count += 1;
    if (gstin.trim()) count += 1;
    return count;
  }, [
    destinationMode,
    advancePaidNum,
    driverBattaNum,
    fastagTollNum,
    estimatedKmNum,
    expectedReturnDate,
    gstin,
  ]);

  const resetForm = () => {
    setConsignee('');
    setQuickFillValue('');
    setDestinationMode('address');
    setDestinationAddress('');
    setBaseFreight('');
    setEstimatedKm('0');
    setFastagToll('0');
    setAdvancePaid('0');
    setDriverBatta('0');
    setGstin('');
    setExpectedReturnDate('');
    setTripStartDate(todayStr);
    setFieldErrors({});
    setSubmitError(null);
    setCreatedTrip(null);
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    if (!consignee.trim()) {
      errors.consignee = 'Customer / consignee name is required.';
    }
    if (!origin.trim()) {
      errors.origin = 'Pickup location is required.';
    }
    const resolvedDest =
      destinationMode === 'hub'
        ? destinationHub.trim()
        : destinationAddress.trim();
    if (!resolvedDest) {
      errors.destination =
        destinationMode === 'hub'
          ? 'Please select a destination hub.'
          : 'Delivery address is required.';
    }
    if (!vehicleReg) {
      errors.vehicleReg = 'Select an available vehicle.';
    }
    if (!driverId) {
      errors.driverId = 'Select an available driver.';
    }
    if (baseFreight.trim() === '' || Number(baseFreight) <= 0) {
      errors.baseFreight = 'Enter a valid freight amount greater than 0.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) return;

    const matchedVeh = vehicles.find((v) => v.regNumber === vehicleReg);
    const matchedDriver = drivers.find((d) => d.id === driverId);
    const shortOrigin = origin.split(' (')[0];
    const resolvedDest =
      destinationMode === 'hub'
        ? destinationHub.split(' (')[0]
        : destinationAddress.trim();

    setIsSubmitting(true);
    try {
      const result = await onCreateBooking({
        origin: shortOrigin,
        destination: resolvedDest,
        tripStartDate,
        expectedReturnDate,
        estimatedKm: estimatedKmNum,
        vehicleReg,
        vehicleType: matchedVeh?.type || 'Commercial Truck',
        driverId: matchedDriver?.id || '',
        driverName: matchedDriver?.name || 'Unassigned',
        driverPhone: matchedDriver?.mobile || '—',
        consignee: consignee.trim(),
        gstin: gstin.trim(),
        baseFreight: baseFreightNum,
        fastagToll: fastagTollNum,
        advancePaid: advancePaidNum,
        driverBatta: driverBattaNum,
        gstType,
      });

      const fallbackTrip: BookingTrip = {
        id: `local-${Date.now()}`,
        company_id: company?.company_id || '',
        bookingCode: 'NEW-LOAD',
        vehicleReg,
        vehicleType: matchedVeh?.type || 'Commercial Truck',
        origin: shortOrigin,
        destination: resolvedDest,
        tripStartDate,
        expectedReturnDate,
        distanceKm: estimatedKmNum,
        driverId: matchedDriver?.id || '',
        driverName: matchedDriver?.name || 'Unassigned',
        driverPhone: matchedDriver?.mobile || '—',
        dispatchPhone: company?.hub_city || '',
        eta: tripStartDate,
        status: 'Loading at Dock 3',
        driverStep: 'Loading',
        cargoSummary: 'General Freight',
        consignee: consignee.trim(),
        gstin: gstin.trim(),
        baseFreight: baseFreightNum,
        fastagToll: fastagTollNum,
        gstType,
        gstAmount,
        totalPayable,
        advancePaid: advancePaidNum,
        driverBatta: driverBattaNum,
        battaStatus: 'Pending',
        telemetryNote: '',
        nextPickup: '',
      };

      setCreatedTrip(result ?? fallbackTrip);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save booking. Please verify details and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==================== EMPTY STATE ====================
  if (vehicles.length === 0 || drivers.length === 0) {
    const missingVehicles = vehicles.length === 0;
    const missingDrivers = drivers.length === 0;

    return (
      <Card>
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title={
            missingVehicles && missingDrivers
              ? 'Add a vehicle and driver first'
              : missingVehicles
                ? 'No vehicles available yet'
                : 'No drivers available yet'
          }
          description="You need at least one vehicle and one active driver registered before creating a new load booking."
          action={
            <>
              {missingVehicles && (
                <Button
                  variant="primary"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => onNavigateOffice('/office/fleet')}
                >
                  Go to Fleet
                </Button>
              )}
              {missingDrivers && (
                <Button
                  variant={missingVehicles ? 'secondary' : 'primary'}
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => onNavigateOffice('/office/drivers/new')}
                >
                  Add Driver
                </Button>
              )}
            </>
          }
        />
      </Card>
    );
  }

  // ==================== SUCCESS STATE ====================
  if (createdTrip) {
    const whatsappUrl = buildCustomerWhatsAppUrl(
      createdTrip,
      company?.name || 'AarFleet'
    );

    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-ds bg-success-soft text-success border border-success-border dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                aria-hidden="true"
              >
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <CardTitle>Booking Saved Successfully</CardTitle>
                <CardDescription>
                  LR #{createdTrip.bookingCode} is ready for dispatch.
                </CardDescription>
              </div>
            </div>
            <Badge variant="success" dot>
              {createdTrip.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 p-4 text-sm">
            <div>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                Customer
              </span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-50">
                {createdTrip.consignee}
              </span>
            </div>
            <div>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                Route
              </span>
              <span className="font-medium text-neutral-900 dark:text-neutral-50">
                {createdTrip.origin} → {createdTrip.destination}
              </span>
            </div>
            <div>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                Vehicle &amp; Driver
              </span>
              <span className="font-mono text-xs font-medium text-neutral-900 dark:text-neutral-50">
                {createdTrip.vehicleReg}
              </span>{' '}
              <span className="text-neutral-500 dark:text-neutral-400">·</span>{' '}
              <span className="text-neutral-800 dark:text-neutral-200">
                {createdTrip.driverName}
              </span>
            </div>
            <div>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                Total Payable
              </span>
              <span className="font-bold tabular-nums text-neutral-900 dark:text-neutral-50">
                {formatINR(createdTrip.totalPayable)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Button
              variant="primary"
              fullWidth
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => {
                if (company) {
                  printLrBiltyPdf(createdTrip, company);
                }
              }}
            >
              Print LR
            </Button>
            <Button
              variant="secondary"
              fullWidth
              leftIcon={<MessageCircle className="h-4 w-4" />}
              onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
            >
              Send WhatsApp update
            </Button>
            <Button
              variant="secondary"
              fullWidth
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={resetForm}
            >
              Create another
            </Button>
          </div>
        </CardContent>

        <CardFooter className="justify-between">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigateOffice('/office/bookings/queue')}
          >
            View Queue
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigateOffice(`/office/bookings/${createdTrip.id}`)}
          >
            Open Trip &amp; Bill Details
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // ==================== ONE-PAGE FORM ====================
  const vehicleOptions = vehicles
    .filter((v) => v.status !== 'Grounded')
    .map((v) => {
      const avail = getVehicleAvailability(v.regNumber, tripStartDate);
      return {
        value: v.regNumber,
        label: `${v.regNumber} (${v.type}) — ${avail.note}`,
        disabled: !avail.available,
      };
    });

  const driverOptions = drivers.map((d) => {
    const isBlocked = d.accountStatus === 'Blocked';
    const avail = getDriverAvailability(d.id, tripStartDate);
    return {
      value: d.id,
      label: `${d.name} (${d.username}) — ${isBlocked ? 'Account Suspended' : avail.note}`,
      disabled: isBlocked || !avail.available,
    };
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 space-y-6">
        {submitError && (
          <Toast
            variant="error"
            title="Could not save booking"
            description={submitError}
            onDismiss={() => setSubmitError(null)}
            className="max-w-none"
          />
        )}

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>New Load Booking</CardTitle>
                <CardDescription>
                  Fill the 5 required fields below to create a load and generate the LR.
                </CardDescription>
              </div>
              <Badge variant="primary" size="sm">
                5 required
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Repeat-customer quick-fill at the top */}
            {uniqueCustomers.length > 0 && (
              <div className="rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 p-3">
                <Select
                  label="Repeat Customer Quick-Fill"
                  placeholder="Pick a recent customer to autofill..."
                  value={quickFillValue}
                  onChange={(e) => {
                    const name = e.target.value;
                    setQuickFillValue(name);
                    const picked = uniqueCustomers.find((c) => c.name === name);
                    if (picked) {
                      setConsignee(picked.name);
                      setGstin(picked.gstin);
                      setFieldErrors((prev) => ({ ...prev, consignee: undefined }));
                    }
                  }}
                  options={uniqueCustomers.map((c) => ({
                    value: c.name,
                    label: c.gstin ? `${c.name} · ${c.gstin}` : c.name,
                  }))}
                />
              </div>
            )}

            {/* Required Field 1: Customer */}
            <Input
              label="1. Customer / Consignee"
              required
              placeholder="e.g. Sri Murugan Textiles Pvt Ltd"
              value={consignee}
              onChange={(e) => {
                setConsignee(e.target.value);
                if (fieldErrors.consignee) {
                  setFieldErrors((prev) => ({ ...prev, consignee: undefined }));
                }
              }}
              error={fieldErrors.consignee}
              disabled={isSubmitting}
              leftIcon={<User className="h-4 w-4" />}
            />

            {/* Required Fields 2 & 3: Pickup & Delivery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="2. Pickup Location"
                required
                value={origin}
                onChange={(e) => {
                  setOrigin(e.target.value);
                  if (fieldErrors.origin) {
                    setFieldErrors((prev) => ({ ...prev, origin: undefined }));
                  }
                }}
                options={hubOptions.map((h) => ({ value: h, label: h }))}
                error={fieldErrors.origin}
                disabled={isSubmitting}
              />

              {destinationMode === 'address' ? (
                <Input
                  label="3. Delivery Address"
                  required
                  placeholder="e.g. SIPCOT Phase II, Hosur"
                  value={destinationAddress}
                  onChange={(e) => {
                    setDestinationAddress(e.target.value);
                    if (fieldErrors.destination) {
                      setFieldErrors((prev) => ({ ...prev, destination: undefined }));
                    }
                  }}
                  error={fieldErrors.destination}
                  disabled={isSubmitting}
                  leftIcon={<MapPin className="h-4 w-4" />}
                  helperText="Switch to Destination Hub under More details if needed."
                />
              ) : (
                <Select
                  label="3. Delivery Hub"
                  required
                  value={destinationHub}
                  onChange={(e) => {
                    setDestinationHub(e.target.value);
                    if (fieldErrors.destination) {
                      setFieldErrors((prev) => ({ ...prev, destination: undefined }));
                    }
                  }}
                  options={destinationHubOptions.map((h) => ({ value: h, label: h }))}
                  error={fieldErrors.destination}
                  disabled={isSubmitting}
                />
              )}
            </div>

            {/* Required Field 4: Vehicle & Driver */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="4a. Vehicle"
                required
                placeholder="Select available vehicle..."
                value={vehicleReg}
                onChange={(e) => {
                  setVehicleReg(e.target.value);
                  if (fieldErrors.vehicleReg) {
                    setFieldErrors((prev) => ({ ...prev, vehicleReg: undefined }));
                  }
                }}
                options={vehicleOptions}
                error={fieldErrors.vehicleReg}
                disabled={isSubmitting}
              />

              <Select
                label="4b. Driver"
                required
                placeholder="Select available driver..."
                value={driverId}
                onChange={(e) => {
                  setDriverId(e.target.value);
                  if (fieldErrors.driverId) {
                    setFieldErrors((prev) => ({ ...prev, driverId: undefined }));
                  }
                }}
                options={driverOptions}
                error={fieldErrors.driverId}
                disabled={isSubmitting}
              />
            </div>

            {/* Required Field 5: Freight Amount */}
            <Input
              label="5. Freight Amount (INR)"
              type="number"
              min={1}
              required
              placeholder="e.g. 38500"
              value={baseFreight}
              onChange={(e) => {
                setBaseFreight(e.target.value);
                if (fieldErrors.baseFreight) {
                  setFieldErrors((prev) => ({ ...prev, baseFreight: undefined }));
                }
              }}
              error={fieldErrors.baseFreight}
              disabled={isSubmitting}
              leftIcon={<IndianRupee className="h-4 w-4" />}
              className="tabular-nums"
            />

            {/* Collapsible "More details" section */}
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                aria-expanded={showMoreDetails}
                onClick={() => setShowMoreDetails((prev) => !prev)}
                rightIcon={
                  showMoreDetails ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )
                }
                className="justify-between"
              >
                <span className="flex items-center gap-2">
                  <span>More details</span>
                  {extraDetailsCount > 0 && (
                    <Badge variant="primary" size="sm">
                      {extraDetailsCount} set
                    </Badge>
                  )}
                </span>
              </Button>

              {showMoreDetails && (
                <div className="mt-4 space-y-4 rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 p-4">
                  {/* Hub toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        Delivery Mode
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Deliver to a customer street address or an AarFleet hub.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={destinationMode === 'address' ? 'primary' : 'secondary'}
                        onClick={() => setDestinationMode('address')}
                      >
                        Address Delivery
                      </Button>
                      <Button
                        size="sm"
                        variant={destinationMode === 'hub' ? 'primary' : 'secondary'}
                        onClick={() => setDestinationMode('hub')}
                      >
                        Destination Hub
                      </Button>
                    </div>
                  </div>

                  {/* Dates & Distance */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="Trip Start Date"
                      type="date"
                      value={tripStartDate}
                      onChange={(e) => setTripStartDate(e.target.value)}
                      disabled={isSubmitting}
                    />
                    <Input
                      label="Expected Return Date"
                      type="date"
                      min={tripStartDate}
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                      helperText="Optional"
                      disabled={isSubmitting}
                    />
                    <Input
                      label="Approx. Distance (km)"
                      type="number"
                      min={0}
                      placeholder="e.g. 340"
                      value={estimatedKm}
                      onChange={(e) => setEstimatedKm(e.target.value)}
                      disabled={isSubmitting}
                      className="tabular-nums"
                    />
                  </div>

                  {/* Advance, Batta, FASTag Toll */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="Advance Paid (INR)"
                      type="number"
                      min={0}
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(e.target.value)}
                      disabled={isSubmitting}
                      className="tabular-nums"
                    />
                    <Input
                      label="Driver Batta (INR)"
                      type="number"
                      min={0}
                      value={driverBatta}
                      onChange={(e) => setDriverBatta(e.target.value)}
                      disabled={isSubmitting}
                      className="tabular-nums"
                    />
                    <Input
                      label="FASTag Toll (INR)"
                      type="number"
                      min={0}
                      value={fastagToll}
                      onChange={(e) => setFastagToll(e.target.value)}
                      disabled={isSubmitting}
                      className="tabular-nums"
                    />
                  </div>

                  {/* GST details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Customer GSTIN"
                      placeholder="e.g. 33AAACL1234F1Z5"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      helperText="Optional for unregistered parties."
                      disabled={isSubmitting}
                      className="font-mono"
                    />

                    {hasAnyGst ? (
                      <Select
                        label="GST Tax Mode"
                        value={gstType}
                        onChange={(e) =>
                          setGstType(e.target.value as 'intra' | 'inter')
                        }
                        disabled={isSubmitting}
                        options={[
                          ...(hasIntra
                            ? [
                                {
                                  value: 'intra',
                                  label: `CGST + SGST (${intraRate}%)`,
                                },
                              ]
                            : []),
                          ...(hasInter
                            ? [
                                {
                                  value: 'inter',
                                  label: `IGST (${igstRate}%)`,
                                },
                              ]
                            : []),
                        ]}
                      />
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                          GST Tax Mode
                        </span>
                        <div className="min-h-[44px] sm:min-h-[40px] flex items-center">
                          <Badge variant="neutral">No GST enabled (0%)</Badge>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right summary card */}
      <div className="lg:col-span-4">
        <Card className="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Freight Summary</CardTitle>
            <CardDescription>
              Live totals including GST, advance, and batta.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">
                Base Freight
              </span>
              <span className="tabular-nums font-medium">
                {formatINR(baseFreightNum)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">
                FASTag Toll
              </span>
              <span className="tabular-nums font-medium">
                {formatINR(fastagTollNum)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">
                {!hasAnyGst
                  ? 'GST (0%)'
                  : gstType === 'intra'
                    ? `GST (${intraRate}% · ${cgstRate}%+${sgstRate}%)`
                    : `IGST (${igstRate}%)`}
              </span>
              <span className="tabular-nums font-medium">
                {formatINR(gstAmount)}
              </span>
            </div>

            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-900 dark:text-neutral-50">
                Total Payable
              </span>
              <span className="text-lg font-bold tabular-nums text-primary-700 dark:text-primary-400">
                {formatINR(totalPayable)}
              </span>
            </div>

            {(advancePaidNum > 0 || driverBattaNum > 0) && (
              <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/70 space-y-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                <div className="flex justify-between">
                  <span>Advance Paid</span>
                  <span className="tabular-nums">{formatINR(advancePaidNum)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Balance Due</span>
                  <span className="tabular-nums font-semibold text-neutral-800 dark:text-neutral-200">
                    {formatINR(Math.max(0, totalPayable - advancePaidNum))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Driver Batta</span>
                  <span className="tabular-nums">{formatINR(driverBattaNum)}</span>
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
            >
              {isSubmitting ? 'Saving Booking...' : 'Save Booking'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              fullWidth
              disabled={isSubmitting}
              onClick={() => onNavigateOffice('/office/hubs')}
            >
              Manage Hubs
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  );
};
