import React, { useEffect, useState } from 'react';
import {
  DESTINATION_HUBS,
  ORIGIN_HUBS,
  formatINR,
} from '../../data/initialData';
import type {
  BookingTab,
  BookingTrip,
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
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
  onRecordAdvance: (tripId: string, additionalAdvance: number) => void;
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
    if (!driverId && drivers[0]?.id) {
      setDriverId(drivers[0].id);
    }
  }, [drivers, driverId]);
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

  const gstAmount = Math.round((baseFreight + fastagToll) * 0.12);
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
    `px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'create'}
            onClick={() => onNavigateOffice('/office/bookings/new')}
            className={tabClass(activeTab === 'create')}
          >
            Booking Engine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'next'}
            onClick={() => onNavigateOffice('/office/bookings/queue')}
            className={tabClass(activeTab === 'next')}
          >
            Next Booking &amp; Dest.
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
            Booking &amp; Bill Details
          </button>
        </div>
        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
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
            <h2 className="font-headline text-headline-sm mb-gutter-lg">
              Create Dispatch Booking
            </h2>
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
                  Driver
                </label>
                <select
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.username})
                    </option>
                  ))}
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
                  Customer GSTIN &amp; Tax Mode
                </label>
                <div className="flex gap-gutter-sm">
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm"
                  />
                  <select
                    value={gstType}
                    onChange={(e) =>
                      setGstType(e.target.value as 'intra' | 'inter')
                    }
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-sm font-label text-label-sm"
                  >
                    <option value="intra">CGST+SGST</option>
                    <option value="inter">IGST</option>
                  </select>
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
                    GST (12% GTA · {gstType === 'intra' ? '6%+6%' : 'IGST'})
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
                <select
                  aria-label={`Update status for ${trip.bookingCode}`}
                  value={trip.status}
                  onChange={(e) =>
                    onUpdateTripStatus(trip.id, e.target.value as TripStatus)
                  }
                  className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm"
                >
                  <option value="Loading at Dock 3">Loading at Dock 3</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="On Time">On Time</option>
                  <option value="Toll Delay">Toll Delay</option>
                  <option value="Breakdown">Breakdown</option>
                  <option value="Delivered">Delivered</option>
                </select>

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
    </section>
  );
};
