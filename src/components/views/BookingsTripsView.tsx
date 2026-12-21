import React, { useEffect, useState } from 'react';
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
  BookingTab,
  BookingTrip,
  CompanyWorkspace,
  Driver,
  HubItem,
  TripStatus,
  Vehicle,
} from '../../types/fleet';

interface BookingsTripsViewProps {
  activeTab: BookingTab;
  trips: BookingTrip[];
  selectedBookingId: string;
  vehicles: Vehicle[];
  drivers: Driver[];
  hubs: HubItem[];
  company?: CompanyWorkspace;
  prefillDraft?: {
    consignee: string;
    baseFreight: number;
  } | null;
  onNavigateOffice: (path: string) => void;
  onCreateBooking: (payload: {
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
  }) => Promise<void>;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => Promise<void> | void;
  onRecordAdvance: (tripId: string, additionalAdvance: number) => void;
}

const TRIP_STATUS_ORDER: Record<TripStatus, number> = {
  'Loading at Dock 3': 0,
  Dispatched: 1,
  'On Time': 2,
  'Toll Delay': 2,
  Breakdown: 2,
  Delivered: 3,
};

function getNextPrimaryStatus(current: TripStatus): {
  status: TripStatus;
  label: string;
} | null {
  if (current === 'Loading at Dock 3') {
    return { status: 'Dispatched', label: 'Dispatch Now →' };
  }
  if (current === 'Dispatched') {
    return { status: 'On Time', label: 'Mark In Transit →' };
  }
  if (current === 'On Time' || current === 'Toll Delay' || current === 'Breakdown') {
    return { status: 'Delivered', label: 'Mark Delivered ✓' };
  }
  return null;
}

function bookingStatusBadge(status: TripStatus): string {
  switch (status) {
    case 'Dispatched':
    case 'On Time':
    case 'Delivered':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'Loading at Dock 3':
    case 'Toll Delay':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Breakdown':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
}

export const BookingsTripsView: React.FC<BookingsTripsViewProps> = ({
  activeTab,
  trips,
  selectedBookingId,
  vehicles,
  drivers,
  hubs,
  company,
  prefillDraft,
  onNavigateOffice,
  onCreateBooking,
  onUpdateTripStatus,
  onRecordAdvance,
}) => {
  const hubOptions =
    hubs.length > 0
      ? hubs.map((h) => `${h.name} (${h.city})`)
      : ORIGIN_HUBS;

  const [origin, setOrigin] = useState(hubOptions[0] || '');
  const [destinationMode, setDestinationMode] = useState<'address' | 'hub'>('address');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [destinationHub, setDestinationHub] = useState(
    hubs.length > 0 ? `${hubs[0].name} (${hubs[0].city})` : DESTINATION_HUBS[0]
  );

  useEffect(() => {
    if (hubs.length > 0) {
      const firstLabel = `${hubs[0].name} (${hubs[0].city})`;
      setOrigin((prev) => (prev && hubOptions.includes(prev) ? prev : firstLabel));
      setDestinationHub((prev) =>
        prev && hubOptions.includes(prev) ? prev : firstLabel
      );
    }
  }, [hubs]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const [tripStartDate, setTripStartDate] = useState(todayStr);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [estimatedKm, setEstimatedKm] = useState(0);
  const [vehicleReg, setVehicleReg] = useState('');
  const [driverId, setDriverId] = useState(drivers[0]?.id || '');
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    trip: BookingTrip;
    nextStatus: TripStatus;
  } | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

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
  const [consignee, setConsignee] = useState('');
  const [gstin, setGstin] = useState('');
  const [baseFreight, setBaseFreight] = useState(0);
  const [fastagToll, setFastagToll] = useState(0);
  const [advancePaid, setAdvancePaid] = useState(0);
  const [driverBatta, setDriverBatta] = useState(0);
  const [gstType, setGstType] = useState<'intra' | 'inter'>('intra');
  const [advanceInput, setAdvanceInput] = useState('5000');

  useEffect(() => {
    if (prefillDraft) {
      setConsignee(prefillDraft.consignee);
      setBaseFreight(prefillDraft.baseFreight);
    }
  }, [prefillDraft]);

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

  const appliedGstRate = !hasAnyGst
    ? 0
    : gstType === 'intra'
      ? intraRate
      : igstRate;
  const gstAmount = Math.round(((baseFreight + fastagToll) * appliedGstRate) / 100);
  const totalPayable = baseFreight + fastagToll + gstAmount;

  const selectedTrip =
    trips.find((t) => t.id === selectedBookingId) || trips[0];

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedVeh = vehicles.find((v) => v.regNumber === vehicleReg);
    const matchedDriver = drivers.find((d) => d.id === driverId);
    const shortOrigin = origin.split(' (')[0];
    const resolvedDest =
      destinationMode === 'hub'
        ? destinationHub.split(' (')[0]
        : destinationAddress.trim() || 'Address Delivery';

    setIsCreatingBooking(true);
    try {
      await onCreateBooking({
        origin: shortOrigin,
        destination: resolvedDest,
        tripStartDate,
        expectedReturnDate,
        estimatedKm: Math.max(0, estimatedKm),
        vehicleReg,
        vehicleType: matchedVeh?.type || 'Commercial Truck',
        driverId: matchedDriver?.id || '',
        driverName: matchedDriver?.name || 'Unassigned',
        driverPhone: matchedDriver?.mobile || '—',
        consignee: consignee.trim() || 'Freight Client',
        gstin: gstin.trim(),
        baseFreight: Math.max(0, baseFreight),
        fastagToll: Math.max(0, fastagToll),
        advancePaid: Math.max(0, advancePaid),
        driverBatta: Math.max(0, driverBatta),
        gstType,
      });
    } finally {
      setIsCreatingBooking(false);
    }
  };

  const tabClass = (active: boolean) =>
    `flex items-center justify-center text-center min-h-[38px] px-2 sm:px-4 py-1.5 rounded-sm font-label text-[12px] sm:text-label-md leading-tight transition-all duration-state-change sm:whitespace-nowrap ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-gutter-md">
        <div
          className="grid grid-cols-3 w-full sm:inline-flex sm:w-auto gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'create'}
            onClick={() => onNavigateOffice('/office/bookings/new')}
            className={tabClass(activeTab === 'create')}
          >
            <span className="sm:hidden">New Load</span>
            <span className="hidden sm:inline">Booking Engine</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'next'}
            onClick={() => onNavigateOffice('/office/bookings/queue')}
            className={tabClass(activeTab === 'next')}
          >
            <span className="sm:hidden">Queue</span>
            <span className="hidden sm:inline">Next Booking &amp; Dest.</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'details'}
            onClick={() =>
              onNavigateOffice(
                `/office/bookings/${selectedTrip?.id || 'trip-1'}`
              )
            }
            className={tabClass(activeTab === 'details')}
          >
            <span className="sm:hidden">Bill Details</span>
            <span className="hidden sm:inline">Booking &amp; Bill Details</span>
          </button>
        </div>
        <span className="self-start sm:self-auto px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
          {trips.length} Active Trips
        </span>
      </div>

      {/* Tab 1: Create Booking (/office/bookings/new) */}
      {activeTab === 'create' && (
        <form
          onSubmit={handleDispatchSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg"
        >
          <article className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-lg">
              <h2 className="font-headline text-headline-sm">
                Create Dispatch Booking
              </h2>
              {(() => {
                const uniqueCustomers = Array.from(
                  new Map(
                    trips
                      .filter((t) => t.consignee?.trim())
                      .map((t) => [t.consignee.trim().toLowerCase(), { name: t.consignee.trim(), gstin: t.gstin || '' }])
                  ).values()
                );
                if (uniqueCustomers.length === 0) return null;
                return (
                  <select
                    aria-label="Quick fill repeat customer"
                    defaultValue=""
                    onChange={(e) => {
                      const picked = uniqueCustomers.find((c) => c.name === e.target.value);
                      if (picked) {
                        setConsignee(picked.name);
                        setGstin(picked.gstin);
                      }
                    }}
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-1.5 font-label text-label-sm"
                  >
                    <option value="">Repeat Customer Quick-Fill…</option>
                    {uniqueCustomers.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                );
              })()}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div>
                <div className="flex items-center justify-between mb-gutter-xs">
                  <label className="font-label text-label-md">
                    Origin Hub
                  </label>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/hubs')}
                    className="font-label text-[11px] underline underline-offset-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                  >
                    Manage Hubs
                  </button>
                </div>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                >
                  {hubOptions.map((hub) => (
                    <option key={hub} value={hub}>
                      {hub}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-gutter-xs">
                  <label className="font-label text-label-md">
                    {destinationMode === 'address'
                      ? 'Address Delivery'
                      : 'Destination Hub'}
                  </label>
                  <div className="inline-flex rounded-md border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden text-[11px] font-label">
                    <button
                      type="button"
                      onClick={() => setDestinationMode('address')}
                      className={`px-2 py-0.5 transition-colors ${
                        destinationMode === 'address'
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container'
                      }`}
                    >
                      Address Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestinationMode('hub')}
                      className={`px-2 py-0.5 transition-colors ${
                        destinationMode === 'hub'
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container'
                      }`}
                    >
                      Destination Hub
                    </button>
                  </div>
                </div>
                {destinationMode === 'address' ? (
                  <input
                    type="text"
                    required
                    placeholder="Enter delivery address (e.g. SIPCOT Phase II, Hosur)"
                    value={destinationAddress}
                    onChange={(e) => setDestinationAddress(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                  />
                ) : (
                  <select
                    value={destinationHub}
                    onChange={(e) => setDestinationHub(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                  >
                    {(hubs.length > 0 ? hubOptions : DESTINATION_HUBS).map((hub) => (
                      <option key={hub} value={hub}>
                        {hub}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Trip Start Date
                </label>
                <input
                  type="date"
                  required
                  value={tripStartDate}
                  onChange={(e) => setTripStartDate(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Expected Return Date (Optional)
                </label>
                <input
                  type="date"
                  min={tripStartDate}
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Approximate Distance (km)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="e.g. 340"
                  value={estimatedKm}
                  onChange={(e) => setEstimatedKm(Number(e.target.value || 0))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Vehicle (Filtered by Trip Date)
                </label>
                <select
                  required
                  value={vehicleReg}
                  onChange={(e) => setVehicleReg(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                >
                  <option value="">Select available vehicle...</option>
                  {vehicles
                    .filter((v) => v.status !== 'Grounded')
                    .map((v) => {
                      const avail = getVehicleAvailability(
                        v.regNumber,
                        tripStartDate
                      );
                      return (
                        <option
                          key={v.id}
                          value={v.regNumber}
                          disabled={!avail.available}
                        >
                          {v.regNumber} ({v.type}) — {avail.note}
                        </option>
                      );
                    })}
                </select>
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Driver (Filtered by Trip Date)
                </label>
                <select
                  required
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                >
                  <option value="">Select available driver...</option>
                  {drivers.map((d) => {
                    const isBlocked = d.accountStatus === 'Blocked';
                    const avail = getDriverAvailability(d.id, tripStartDate);
                    const disabled = isBlocked || !avail.available;
                    return (
                      <option key={d.id} value={d.id} disabled={disabled}>
                        {d.name} ({d.username}) —{' '}
                        {isBlocked ? 'Account Suspended' : avail.note}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Consignee / Customer
                </label>
                <input
                  type="text"
                  value={consignee}
                  onChange={(e) => setConsignee(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  {hasAnyGst ? 'Customer GSTIN & Tax Mode' : 'Customer GSTIN (Optional)'}
                </label>
                <div className="flex gap-gutter-sm">
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder={hasAnyGst ? 'e.g. 33AAACL1234F1Z5' : 'Optional'}
                    className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm"
                  />
                  {hasAnyGst ? (
                    <select
                      value={gstType}
                      onChange={(e) =>
                        setGstType(e.target.value as 'intra' | 'inter')
                      }
                      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-sm font-label text-label-sm"
                    >
                      {hasIntra && (
                        <option value="intra">
                          CGST+SGST ({intraRate}%)
                        </option>
                      )}
                      {hasInter && (
                        <option value="inter">
                          IGST ({igstRate}%)
                        </option>
                      )}
                    </select>
                  ) : (
                    <span className="inline-flex items-center px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      No GST (0%)
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Base Freight (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={baseFreight}
                  onChange={(e) => setBaseFreight(Number(e.target.value || 0))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  FASTag Toll Estimate (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={fastagToll}
                  onChange={(e) => setFastagToll(Number(e.target.value || 0))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Advance Paid (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(Number(e.target.value || 0))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Driver Batta (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={driverBatta}
                  onChange={(e) => setDriverBatta(Number(e.target.value || 0))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
            </div>
          </article>

          <article className="lg:col-span-4 rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest text-light-inverse-on-surface dark:text-dark-on-surface p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div>
              <h3 className="font-headline text-headline-sm mb-gutter-md">
                Freight &amp; GST Summary
              </h3>
              <div className="flex flex-col gap-gutter-sm font-body text-body-md">
                <div className="flex justify-between">
                  <span className="opacity-80">Base Freight</span>
                  <span className="tabular-nums">{formatINR(baseFreight)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-80">FASTag Toll</span>
                  <span className="tabular-nums">{formatINR(fastagToll)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-80">
                    {!hasAnyGst
                      ? 'GST (Disabled in Profile · 0%)'
                      : gstType === 'intra'
                        ? `GST (${intraRate}% · ${cgstRate}%+${sgstRate}%)`
                        : `IGST (${igstRate}%)`}
                  </span>
                  <span className="tabular-nums">{formatINR(gstAmount)}</span>
                </div>
                <div className="border-t border-light-outline/40 pt-gutter-sm mt-gutter-xs flex justify-between font-title text-title-lg">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatINR(totalPayable)}</span>
                </div>
                <div className="flex justify-between text-body-sm opacity-80 pt-1">
                  <span>Advance Paid</span>
                  <span className="tabular-nums">{formatINR(advancePaid)}</span>
                </div>
                <div className="flex justify-between text-body-sm opacity-80">
                  <span>Driver Batta</span>
                  <span className="tabular-nums">{formatINR(driverBatta)}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isCreatingBooking}
              className="w-full py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-primary text-light-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity"
            >
              {isCreatingBooking ? 'Creating Booking...' : 'Create Booking (Loading)'}
            </button>
          </article>
        </form>
      )}

      {/* Tab 2: Next Booking & Dest. (/office/bookings/queue) */}
      {activeTab === 'next' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {trips.map((trip) => (
            <article
              key={trip.id}
              className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-mono text-mono-sm">{trip.bookingCode}</span>
                <span
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${bookingStatusBadge(
                    trip.status
                  )}`}
                >
                  {trip.status}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm">
                {trip.origin} → {trip.destination} ({trip.distanceKm} km)
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Vehicle: {trip.vehicleReg} • Driver: {trip.driverName} • ETA{' '}
                {trip.eta}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Consignee: {trip.consignee} · Driver Step: {trip.driverStep}
              </p>
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {(() => {
                    const nextStep = getNextPrimaryStatus(trip.status);
                    const currentRank = TRIP_STATUS_ORDER[trip.status] ?? 0;
                    return (
                      <>
                        {nextStep && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingStatusChange({
                                trip,
                                nextStatus: nextStep.status,
                              })
                            }
                            className="px-gutter-md py-gutter-xs rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity whitespace-nowrap"
                          >
                            {nextStep.label}
                          </button>
                        )}
                        {trip.status !== 'Delivered' && (
                          <select
                            aria-label={`Update status for ${trip.bookingCode}`}
                            value={trip.status}
                            onChange={(e) => {
                              const target = e.target.value as TripStatus;
                              if (target === trip.status) return;
                              setPendingStatusChange({ trip, nextStatus: target });
                            }}
                            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm"
                          >
                            {(
                              [
                                'Loading at Dock 3',
                                'Dispatched',
                                'On Time',
                                'Toll Delay',
                                'Breakdown',
                                'Delivered',
                              ] as TripStatus[]
                            ).map((st) => (
                              <option
                                key={st}
                                value={st}
                                disabled={TRIP_STATUS_ORDER[st] < currentRank}
                              >
                                {st}
                                {TRIP_STATUS_ORDER[st] < currentRank ? ' (Locked)' : ''}
                              </option>
                            ))}
                          </select>
                        )}
                        {trip.status === 'Delivered' && (
                          <span className="font-label text-label-sm text-light-success dark:text-dark-success">
                            Trip Completed (Locked)
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateOffice(`/office/bookings/${trip.id}`)}
                  className="font-label text-label-md underline underline-offset-4"
                >
                  View Trip &amp; Bill Details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Tab 3: Booking & Bill Details (/office/bookings/[id]) */}
      {activeTab === 'details' && selectedTrip && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Booking Record:
            </span>
            <select
              value={selectedTrip.id}
              onChange={(e) =>
                onNavigateOffice(`/office/bookings/${e.target.value}`)
              }
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-mono text-mono-sm"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.bookingCode} — {t.origin} → {t.destination}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <article className="lg:col-span-7 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-sm">
                  Trip Summary #{selectedTrip.bookingCode}
                </h2>
                <span
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${bookingStatusBadge(
                    selectedTrip.status
                  )}`}
                >
                  {selectedTrip.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-gutter-md font-body text-body-md">
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    Customer
                  </span>
                  {selectedTrip.consignee}
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    GSTIN
                  </span>
                  <span className="font-mono text-mono-sm">{selectedTrip.gstin}</span>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    Advance Paid
                  </span>
                  <span className="tabular-nums">
                    {formatINR(selectedTrip.advancePaid)}
                  </span>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    Balance Due
                  </span>
                  <span className="tabular-nums font-title">
                    {formatINR(
                      Math.max(
                        0,
                        selectedTrip.totalPayable - selectedTrip.advancePaid
                      )
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    Driver Batta
                  </span>
                  <span className="tabular-nums">
                    {formatINR(selectedTrip.driverBatta)} ({selectedTrip.battaStatus})
                  </span>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-body-sm">
                    Assigned Vehicle &amp; Driver
                  </span>
                  <span>
                    {selectedTrip.vehicleReg} · {selectedTrip.driverName}
                  </span>
                </div>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {selectedTrip.telemetryNote}
              </p>

              <div className="pt-gutter-md mt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center gap-gutter-sm">
                <input
                  type="number"
                  min={0}
                  value={advanceInput}
                  onChange={(e) => setAdvanceInput(e.target.value)}
                  aria-label="Advance payment amount"
                  className="w-32 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-xs font-body text-body-sm tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = Number(advanceInput || 0);
                    if (val > 0) onRecordAdvance(selectedTrip.id, val);
                  }}
                  className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                >
                  Record Advance Payment
                </button>
                <button
                  type="button"
                  onClick={() =>
                    company && printLrBiltyPdf(selectedTrip, company)
                  }
                  disabled={!company}
                  className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    description
                  </span>
                  Print LR / Bilty
                </button>
                <a
                  href={buildCustomerWhatsAppUrl(
                    selectedTrip,
                    company?.name || 'AarFleet'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-gutter-md py-gutter-xs rounded-md bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-md inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    chat
                  </span>
                  WhatsApp Update
                </a>
              </div>
            </article>

            <article className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div>
                <h3 className="font-title text-title-lg mb-gutter-sm">
                  Invoice Preview
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tax Invoice #INV-TN-2026-412 •{' '}
                  {selectedTrip.gstType === 'intra'
                    ? 'CGST (6%) + SGST (6%) Intra-state Tamil Nadu'
                    : 'IGST (12%) Inter-state Supply'}
                </p>
                <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs font-body text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Freight + FASTag
                    </span>
                    <span className="tabular-nums">
                      {formatINR(
                        selectedTrip.baseFreight + selectedTrip.fastagToll
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      GST (12%)
                    </span>
                    <span className="tabular-nums">
                      {formatINR(selectedTrip.gstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between font-title text-title-md pt-gutter-xs">
                    <span>Grand Total</span>
                    <span className="tabular-nums">
                      {formatINR(selectedTrip.totalPayable)}
                    </span>
                  </div>
                  <div className="mt-gutter-sm pt-gutter-sm border-t border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                    <div className="flex justify-between text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span>Est. Trip Expenses (Toll + Batta)</span>
                      <span className="tabular-nums">
                        - {formatINR(selectedTrip.fastagToll + selectedTrip.driverBatta)}
                      </span>
                    </div>
                    <div className="flex justify-between font-title text-title-sm text-light-on-success-container dark:text-dark-on-success-container">
                      <span>Est. Net Margin (Pre-Fuel)</span>
                      <span className="tabular-nums">
                        {formatINR(selectedTrip.baseFreight - selectedTrip.driverBatta)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateOffice('/office/billing')}
                className="w-full py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                Open GST Invoices Ledger
              </button>
            </article>
          </div>
        </div>
      )}

      {/* Ordered Trip Status Confirmation Modal */}
      {pendingStatusChange && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-gutter-md"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pendingStatusChange.trip.bookingCode}
              </p>
              <h3 className="font-headline text-headline-sm mt-1">
                Confirm Status Update
              </h3>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Move this trip from{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {pendingStatusChange.trip.status}
              </strong>{' '}
              to{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {pendingStatusChange.nextStatus}
              </strong>
              ?
            </p>
            <div className="p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high font-body text-body-sm">
              {pendingStatusChange.nextStatus === 'Delivered'
                ? `This completes the trip and releases ${pendingStatusChange.trip.vehicleReg} & ${pendingStatusChange.trip.driverName} as Available.`
                : `Previous stages will be locked so this trip moves forward cleanly.`}
            </div>
            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => setPendingStatusChange(null)}
                className="px-gutter-lg py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={async () => {
                  setIsUpdatingStatus(true);
                  try {
                    await onUpdateTripStatus(
                      pendingStatusChange.trip.id,
                      pendingStatusChange.nextStatus
                    );
                    setPendingStatusChange(null);
                  } finally {
                    setIsUpdatingStatus(false);
                  }
                }}
                className="px-gutter-lg py-gutter-xs rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-60"
              >
                {isUpdatingStatus ? 'Updating...' : 'Confirm Move'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
