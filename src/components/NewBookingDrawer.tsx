import React, { useEffect, useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { DESTINATION_HUBS, ORIGIN_HUBS, formatINR } from '../data/initialData';
import {
  buildCustomerWhatsAppUrl,
  printLrBiltyPdf,
} from '../utils/printLrBiltyPdf';
import type {
  BookingTrip,
  CompanyWorkspace,
  Driver,
  HubItem,
  Vehicle,
} from '../types/fleet';
import type { CreateBookingPayload } from './views/NewLoadBookingForm';

export interface NewBookingPrefill {
  consignee?: string;
  pickup?: string;
  delivery?: string;
  baseFreight?: number;
  gstin?: string;
}

interface NewBookingDrawerProps {
  open: boolean;
  onClose: () => void;
  trips: BookingTrip[];
  vehicles: Vehicle[];
  drivers: Driver[];
  hubs: HubItem[];
  company: CompanyWorkspace;
  prefill?: NewBookingPrefill | null;
  onCreateBooking: (payload: CreateBookingPayload) => Promise<BookingTrip | void>;
  onNavigateOffice: (path: string) => void;
}

export const NewBookingDrawer: React.FC<NewBookingDrawerProps> = ({
  open,
  onClose,
  trips,
  vehicles,
  drivers,
  hubs,
  company,
  prefill,
  onCreateBooking,
  onNavigateOffice,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const hubOptions = useMemo(
    () =>
      hubs.length > 0
        ? hubs.map((h) => `${h.name} (${h.city})`)
        : DESTINATION_HUBS,
    [hubs]
  );

  const repeatCustomers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; gstin: string; pickup: string }
    >();
    for (const t of trips) {
      const name = t.consignee?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name,
          gstin: t.gstin || '',
          pickup: t.origin || '',
        });
      }
    }
    return Array.from(map.values()).slice(0, 5);
  }, [trips]);

  const [customer, setCustomer] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [deliveryType, setDeliveryType] = useState<'address' | 'hub'>('address');
  const [pickup, setPickup] = useState('');
  const [delivery, setDelivery] = useState('');
  const [hub, setHub] = useState('');
  const [tripDate, setTripDate] = useState(todayStr);
  const [vehicleReg, setVehicleReg] = useState('');
  const [driverId, setDriverId] = useState('');
  const [freight, setFreight] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [advance, setAdvance] = useState('');
  const [batta, setBatta] = useState('');
  const [gstin, setGstin] = useState('');
  const [weight, setWeight] = useState('');
  const [material, setMaterial] = useState('');
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdTrip, setCreatedTrip] = useState<BookingTrip | null>(null);

  const availableVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (v.status === 'Grounded') return false;
      const busy = trips.find(
        (t) =>
          t.vehicleReg === v.regNumber &&
          t.status !== 'Delivered' &&
          (!t.expectedReturnDate || tripDate <= t.expectedReturnDate)
      );
      return !busy;
    });
  }, [vehicles, trips, tripDate]);

  const availableDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (d.accountStatus === 'Blocked') return false;
      const busy = trips.find(
        (t) =>
          t.driverId === d.id &&
          t.status !== 'Delivered' &&
          (!t.expectedReturnDate || tripDate <= t.expectedReturnDate)
      );
      return !busy;
    });
  }, [drivers, trips, tripDate]);

  useEffect(() => {
    if (!open) return;
    setCustomer(prefill?.consignee || '');
    setPickup(prefill?.pickup || (hubs[0]?.city ?? ORIGIN_HUBS[0]?.split(' (')[0] ?? ''));
    setDelivery(prefill?.delivery || '');
    setHub('');
    setTripDate(todayStr);
    setFreight(prefill?.baseFreight ? String(prefill.baseFreight) : '');
    setGstin(prefill?.gstin || '');
    setAdvance('');
    setBatta('');
    setWeight('');
    setMaterial('');
    setQuickNote('');
    setDeliveryType('address');
    setShowMore(false);
    setErrors({});
    setSubmitError(null);
    setCreatedTrip(null);
    setVehicleReg('');
    setDriverId('');
  }, [open, prefill, hubs, todayStr]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const freightNum = parseFloat(freight);
  const advanceNum = parseFloat(advance);
  const battaNum = parseFloat(batta);
  const hasFreight = !Number.isNaN(freightNum) && freightNum >= 0;

  const balanceDue = hasFreight
    ? freightNum - (Number.isNaN(advanceNum) ? 0 : advanceNum)
    : null;
  const estMargin = hasFreight
    ? freightNum - (Number.isNaN(battaNum) ? 0 : battaNum)
    : null;

  const clearErr = (k: string) =>
    setErrors((prev) => (prev[k] ? { ...prev, [k]: false } : prev));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const nextErr: Record<string, boolean> = {};
    if (!customer.trim()) nextErr.customer = true;
    if (!pickup.trim()) nextErr.pickup = true;
    const resolvedDest =
      deliveryType === 'hub' ? hub.split(' (')[0].trim() : delivery.trim();
    if (!resolvedDest) nextErr.delivery = true;
    if (!tripDate) nextErr.date = true;
    if (!vehicleReg) nextErr.vehicle = true;
    if (!driverId) nextErr.driver = true;
    if (!(freightNum > 0)) nextErr.freight = true;

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    const matchedVeh = vehicles.find((v) => v.regNumber === vehicleReg);
    const matchedDrv = drivers.find((d) => d.id === driverId);

    setIsSubmitting(true);
    try {
      const result = await onCreateBooking({
        origin: pickup.trim(),
        destination: resolvedDest,
        tripStartDate: tripDate,
        expectedReturnDate: '',
        estimatedKm: 0,
        vehicleReg,
        vehicleType: matchedVeh?.type || 'Commercial Truck',
        driverId: matchedDrv?.id || '',
        driverName: matchedDrv?.name || 'Unassigned',
        driverPhone: matchedDrv?.mobile || '—',
        consignee: customer.trim(),
        gstin: gstin.trim().toUpperCase(),
        baseFreight: Math.max(0, freightNum || 0),
        fastagToll: 0,
        advancePaid: Math.max(0, Number.isNaN(advanceNum) ? 0 : advanceNum),
        driverBatta: Math.max(0, Number.isNaN(battaNum) ? 0 : battaNum),
        gstType: 'intra',
      });

      const savedTrip: BookingTrip = result ?? {
        id: `local-${Date.now()}`,
        company_id: company.company_id,
        bookingCode: 'NEW',
        vehicleReg,
        vehicleType: matchedVeh?.type || 'Commercial Truck',
        origin: pickup.trim(),
        destination: resolvedDest,
        tripStartDate: tripDate,
        distanceKm: 0,
        driverId: matchedDrv?.id || '',
        driverName: matchedDrv?.name || 'Unassigned',
        driverPhone: matchedDrv?.mobile || '—',
        dispatchPhone: '',
        eta: tripDate,
        status: 'Loading at Dock 3',
        driverStep: 'Loading',
        cargoSummary: material.trim() || 'General cargo',
        consignee: customer.trim(),
        gstin: gstin.trim().toUpperCase(),
        baseFreight: freightNum,
        fastagToll: 0,
        gstType: 'intra',
        gstAmount: 0,
        totalPayable: freightNum,
        advancePaid: Math.max(0, Number.isNaN(advanceNum) ? 0 : advanceNum),
        driverBatta: Math.max(0, Number.isNaN(battaNum) ? 0 : battaNum),
        battaStatus: 'Pending',
        telemetryNote: '',
        nextPickup: '',
      };
      setCreatedTrip(savedTrip);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to create booking.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="af-scrim" onClick={onClose} aria-hidden="true" />
      <aside
        className="af-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="af-dr-title"
      >
        <div className="af-dr-head">
          <h2 id="af-dr-title">New booking</h2>
          <button
            type="button"
            className="af-ibtn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {createdTrip ? (
          <div className="af-dr-body">
            <div className="af-done">
              <div className="af-ok">
                <Check size={28} strokeWidth={2.4} />
              </div>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
                Booking {createdTrip.bookingCode} created
              </h2>
              <p className="af-muted" style={{ margin: 0 }}>
                {createdTrip.consignee}, {createdTrip.origin} to{' '}
                {createdTrip.destination}. {createdTrip.driverName} is assigned
                with <span className="af-mono">{createdTrip.vehicleReg}</span>.
              </p>
              <div style={{ display: 'grid', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="af-btn af-btn-light"
                  onClick={() => printLrBiltyPdf(createdTrip, company)}
                >
                  Print LR
                </button>
                <button
                  type="button"
                  className="af-btn af-btn-light"
                  onClick={() =>
                    window.open(
                      buildCustomerWhatsAppUrl(createdTrip, company.name),
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                >
                  Send WhatsApp update
                </button>
                <button
                  type="button"
                  className="af-btn af-btn-dark"
                  onClick={() => {
                    setCreatedTrip(null);
                    setCustomer('');
                    setDelivery('');
                    setFreight('');
                    setAdvance('');
                    setBatta('');
                    setGstin('');
                    setWeight('');
                    setMaterial('');
                    setQuickNote('');
                    setVehicleReg('');
                    setDriverId('');
                  }}
                >
                  Create another booking
                </button>
                <button
                  type="button"
                  className="af-btn af-btn-light"
                  onClick={() => {
                    onClose();
                    onNavigateOffice(`/office/bookings/${createdTrip.id}`);
                  }}
                >
                  View the trip
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'contents' }}>
            <div className="af-dr-body">
              <p className="af-muted" style={{ margin: 0 }}>
                Fill the five required parts. Advance, batta and GST details are
                optional.
              </p>

              {submitError && (
                <div
                  role="alert"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: 'var(--red-soft)',
                    color: 'var(--red-ink)',
                    fontWeight: 700,
                    fontSize: 13.5,
                  }}
                >
                  {submitError}
                </div>
              )}

              {/* 1. Customer */}
              <div className="af-sec">
                <h3>Customer</h3>
                <div className={`af-fld ${errors.customer ? 'bad' : ''}`}>
                  <label htmlFor="af-f-customer">Customer name *</label>
                  <input
                    id="af-f-customer"
                    autoFocus
                    autoComplete="off"
                    placeholder="Search or type a new customer"
                    value={customer}
                    onChange={(e) => {
                      setCustomer(e.target.value);
                      clearErr('customer');
                    }}
                  />
                  {errors.customer && (
                    <span className="af-err">Enter the customer name.</span>
                  )}
                </div>

                {repeatCustomers.length > 0 && (
                  <div>
                    <div
                      className="af-small af-muted"
                      style={{ fontWeight: 700, marginBottom: 6 }}
                    >
                      Repeat customers
                    </div>
                    <div className="af-quick">
                      {repeatCustomers.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => {
                            setCustomer(c.name);
                            setGstin(c.gstin);
                            if (!pickup && c.pickup) setPickup(c.pickup);
                            setQuickNote(
                              'Filled from the last trip. GSTIN is saved under More details.'
                            );
                            clearErr('customer');
                          }}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                    {quickNote && (
                      <div
                        className="af-small"
                        style={{ marginTop: 6, fontWeight: 600 }}
                      >
                        {quickNote}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2 & 3. Route and date */}
              <div className="af-sec">
                <h3>Route and date</h3>
                <div
                  className="af-seg"
                  role="group"
                  aria-label="Delivery type"
                  style={{ justifySelf: 'start' }}
                >
                  <button
                    type="button"
                    aria-pressed={deliveryType === 'address'}
                    onClick={() => setDeliveryType('address')}
                  >
                    Address delivery
                  </button>
                  <button
                    type="button"
                    aria-pressed={deliveryType === 'hub'}
                    onClick={() => setDeliveryType('hub')}
                  >
                    Destination hub
                  </button>
                </div>

                <div className="af-g2">
                  <div className={`af-fld ${errors.pickup ? 'bad' : ''}`}>
                    <label htmlFor="af-f-pickup">Pickup location *</label>
                    <input
                      id="af-f-pickup"
                      placeholder="Town or address"
                      value={pickup}
                      onChange={(e) => {
                        setPickup(e.target.value);
                        clearErr('pickup');
                      }}
                    />
                    {errors.pickup && (
                      <span className="af-err">Enter the pickup location.</span>
                    )}
                  </div>

                  <div className={`af-fld ${errors.delivery ? 'bad' : ''}`}>
                    <label
                      htmlFor={
                        deliveryType === 'hub' ? 'af-f-hub' : 'af-f-delivery'
                      }
                    >
                      {deliveryType === 'hub'
                        ? 'Destination hub *'
                        : 'Delivery address *'}
                    </label>
                    {deliveryType === 'hub' ? (
                      <select
                        id="af-f-hub"
                        value={hub}
                        onChange={(e) => {
                          setHub(e.target.value);
                          clearErr('delivery');
                        }}
                      >
                        <option value="">Choose a hub</option>
                        {hubOptions.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="af-f-delivery"
                        placeholder="Town or address"
                        value={delivery}
                        onChange={(e) => {
                          setDelivery(e.target.value);
                          clearErr('delivery');
                        }}
                      />
                    )}
                    {errors.delivery && (
                      <span className="af-err">Enter where the load goes.</span>
                    )}
                  </div>
                </div>

                <div
                  className={`af-fld ${errors.date ? 'bad' : ''}`}
                  style={{ maxWidth: 220 }}
                >
                  <label htmlFor="af-f-date">Pickup date *</label>
                  <input
                    id="af-f-date"
                    type="date"
                    value={tripDate}
                    onChange={(e) => {
                      setTripDate(e.target.value);
                      clearErr('date');
                    }}
                  />
                  {errors.date && (
                    <span className="af-err">Choose a pickup date.</span>
                  )}
                </div>
              </div>

              {/* 4. Vehicle and driver */}
              <div className="af-sec">
                <h3>Vehicle and driver</h3>
                <div className="af-g2">
                  <div className={`af-fld ${errors.vehicle ? 'bad' : ''}`}>
                    <label htmlFor="af-f-vehicle">Vehicle *</label>
                    <select
                      id="af-f-vehicle"
                      value={vehicleReg}
                      onChange={(e) => {
                        setVehicleReg(e.target.value);
                        clearErr('vehicle');
                      }}
                    >
                      <option value="">Choose a vehicle</option>
                      {availableVehicles.map((v) => (
                        <option key={v.id} value={v.regNumber}>
                          {v.regNumber} · {v.type}
                        </option>
                      ))}
                    </select>
                    {errors.vehicle && (
                      <span className="af-err">
                        Choose an available vehicle.
                      </span>
                    )}
                  </div>

                  <div className={`af-fld ${errors.driver ? 'bad' : ''}`}>
                    <label htmlFor="af-f-driver">Driver *</label>
                    <select
                      id="af-f-driver"
                      value={driverId}
                      onChange={(e) => {
                        setDriverId(e.target.value);
                        clearErr('driver');
                      }}
                    >
                      <option value="">Choose a driver</option>
                      {availableDrivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    {errors.driver && (
                      <span className="af-err">
                        Choose an available driver.
                      </span>
                    )}
                  </div>
                </div>
                <span className="af-small af-muted">
                  Only vehicles and drivers free on the pickup date are listed:{' '}
                  {availableVehicles.length} vehicles, {availableDrivers.length}{' '}
                  drivers.
                </span>
              </div>

              {/* 5. Freight */}
              <div className="af-sec">
                <h3>Freight</h3>
                <div
                  className={`af-fld ${errors.freight ? 'bad' : ''}`}
                  style={{ maxWidth: 260 }}
                >
                  <label htmlFor="af-f-freight">Freight amount *</label>
                  <div className="af-rs">
                    <span>₹</span>
                    <input
                      id="af-f-freight"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      placeholder="0"
                      value={freight}
                      onChange={(e) => {
                        setFreight(e.target.value);
                        clearErr('freight');
                      }}
                    />
                  </div>
                  {errors.freight && (
                    <span className="af-err">
                      Enter the agreed freight amount.
                    </span>
                  )}
                </div>
              </div>

              {/* Collapsible More details */}
              <button
                type="button"
                className="af-more"
                aria-expanded={showMore}
                onClick={() => setShowMore((prev) => !prev)}
              >
                <span>
                  More details
                  <br />
                  <span className="af-small af-muted" style={{ fontWeight: 500 }}>
                    Advance, batta, GSTIN, weight, material
                  </span>
                </span>
                <span aria-hidden="true" style={{ fontSize: 22 }}>
                  {showMore ? '−' : '+'}
                </span>
              </button>

              {showMore && (
                <div className="af-sec">
                  <div className="af-g2">
                    <div className="af-fld">
                      <label htmlFor="af-f-advance">Advance received</label>
                      <div className="af-rs">
                        <span>₹</span>
                        <input
                          id="af-f-advance"
                          type="number"
                          min={0}
                          inputMode="numeric"
                          placeholder="0"
                          value={advance}
                          onChange={(e) => setAdvance(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="af-fld">
                      <label htmlFor="af-f-batta">Driver batta</label>
                      <div className="af-rs">
                        <span>₹</span>
                        <input
                          id="af-f-batta"
                          type="number"
                          min={0}
                          inputMode="numeric"
                          placeholder="0"
                          value={batta}
                          onChange={(e) => setBatta(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="af-fld">
                      <label htmlFor="af-f-gstin">Customer GSTIN</label>
                      <input
                        id="af-f-gstin"
                        placeholder="33AAAAA0000A1Z5"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        style={{ textTransform: 'uppercase' }}
                        className="af-mono"
                      />
                    </div>
                    <div className="af-fld">
                      <label htmlFor="af-f-weight">Weight (tonnes)</label>
                      <input
                        id="af-f-weight"
                        type="number"
                        min={0}
                        step="0.1"
                        inputMode="decimal"
                        placeholder="0.0"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="af-fld">
                    <label htmlFor="af-f-material">Material description</label>
                    <input
                      id="af-f-material"
                      placeholder="For example, 400 bags of cement"
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="af-dr-foot">
              <div className="af-sumgrid">
                <div>
                  Balance due
                  <b>{balanceDue === null ? '—' : formatINR(balanceDue)}</b>
                </div>
                <div>
                  Driver batta
                  <b>{Number.isNaN(battaNum) ? '—' : formatINR(battaNum)}</b>
                </div>
                <div>
                  Est. margin before fuel
                  <b>{estMargin === null ? '—' : formatINR(estMargin)}</b>
                </div>
              </div>
              <button
                className="af-btn af-btn-dark"
                type="submit"
                disabled={isSubmitting}
                style={{ minHeight: 52 }}
              >
                {isSubmitting ? 'Creating booking…' : 'Create booking'}
              </button>
            </div>
          </form>
        )}
      </aside>
    </>
  );
};
