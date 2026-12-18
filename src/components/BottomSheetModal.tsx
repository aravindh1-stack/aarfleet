import React, { useEffect, useState } from 'react';
import { formatINR, formatKm } from '../data/initialData';
import { buildWhatsAppShareUrl } from '../services/fleetService';
import { printInvoiceReceiptPdf } from '../utils/printInvoicePdf';
import type {
  BottomSheetState,
  FleetAppState,
  LeadStage,
  TripStatus,
} from '../types/fleet';

interface BottomSheetModalProps {
  sheet: BottomSheetState;
  state: FleetAppState;
  onClose: () => void;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => Promise<void> | void;
  onRecordInvoicePayment: (invoiceId: string, amount: number) => Promise<void> | void;
  onAddFuelLog: (payload: {
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    distanceCovered: number;
  }) => Promise<void> | void;
  onUpdateOdometer: (payload: {
    vehicleReg: string;
    endKm: number;
    markCompleted: boolean;
  }) => Promise<void> | void;
  onAddLead: (payload: {
    company: string;
    route: string;
    source: string;
    estimatedValue: number;
    stage: LeadStage;
    contactPerson: string;
    phone: string;
  }) => Promise<void> | void;
  onAddVehicle: (payload: {
    regNumber: string;
    type: string;
    assignedDriver: string;
    fcExpiry: string;
    permitExpiry: string;
    insuranceExpiry: string;
  }) => Promise<void> | void;
  onRenewVehicleDoc: (vehicleId: string) => Promise<void> | void;
  onResolveExpiryAlert: (alertId: string) => Promise<void> | void;
  onNavigateOffice?: (path: string) => void;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  sheet,
  state,
  onClose,
  onUpdateTripStatus,
  onRecordInvoicePayment,
  onAddFuelLog,
  onUpdateOdometer,
  onAddLead,
  onAddVehicle,
  onRenewVehicleDoc,
  onResolveExpiryAlert,
  onNavigateOffice,
}) => {
  const [fuelVehicle, setFuelVehicle] = useState('');
  const [fuelLiters, setFuelLiters] = useState('110');
  const [fuelCost, setFuelCost] = useState('10395');
  const [fuelOdoKm, setFuelOdoKm] = useState('');
  const [partialPayAmount, setPartialPayAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [odoVehicle, setOdoVehicle] = useState('');
  const [odoEndKm, setOdoEndKm] = useState('142950');
  const [odoMarkDone, setOdoMarkDone] = useState(false);

  const [leadCompany, setLeadCompany] = useState('');
  const [leadRoute, setLeadRoute] = useState('Chennai → Madurai');
  const [leadSource, setLeadSource] = useState('WhatsApp');
  const [leadValue, setLeadValue] = useState('32000');
  const [leadContact, setLeadContact] = useState('');
  const [leadPhone, setLeadPhone] = useState('+91 ');

  const [vehReg, setVehReg] = useState('TN 11 BC ');
  const [vehType, setVehType] = useState('32ft MXL Container');
  const [vehDriver, setVehDriver] = useState('Unassigned');
  const [vehFc, setVehFc] = useState('2027-12-15');
  const [vehPermit, setVehPermit] = useState('2027-12-20');
  const [vehIns, setVehIns] = useState('2027-11-30');

  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    setCopiedCreds(false);
    setIsSubmitting(false);
    if (sheet.type === 'fuel-entry') {
      const targetVeh =
        sheet.defaultVehicle || state.vehicles[0]?.regNumber || '';
      setFuelVehicle(targetVeh);
      const prevFuel = state.fuelLogs.find(
        (f) => f.vehicleReg === targetVeh && f.odometerKm
      );
      const prevDuty = state.dutyLogs.find((d) => d.vehicleReg === targetVeh);
      const prevKm = prevFuel?.odometerKm ?? prevDuty?.endKm ?? 0;
      setFuelOdoKm(prevKm > 0 ? String(prevKm + 350) : '');
    } else if (sheet.type === 'invoice-preview') {
      const inv =
        state.invoices.find((i) => i.id === sheet.invoiceId) ||
        state.invoices[0];
      if (inv) {
        const balance = Math.max(0, inv.total - (inv.paidAmount || 0));
        setPartialPayAmount(String(balance));
      }
    } else if (sheet.type === 'odometer-update') {
      const targetReg =
        sheet.vehicleReg || state.dutyLogs[0]?.vehicleReg || state.vehicles[0]?.regNumber || '';
      setOdoVehicle(targetReg);
      const existing = state.dutyLogs.find((d) => d.vehicleReg === targetReg);
      if (existing) {
        setOdoEndKm(String(existing.endKm + 45));
      }
      setOdoMarkDone(false);
    }
  }, [sheet, state.dutyLogs, state.vehicles]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sheet.type !== 'closed') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheet.type, onClose]);

  if (sheet.type === 'closed') return null;

  let title = 'Details';
  let content: React.ReactNode = null;
  let footer: React.ReactNode = (
    <button
      type="button"
      onClick={onClose}
      className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
    >
      Done
    </button>
  );

  if (sheet.type === 'driver-credentials') {
    const creds = sheet.credentials;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://aarfleet.in';
    const waUrl = buildWhatsAppShareUrl({
      driverName: creds.driverName,
      username: creds.username,
      tempPassword: creds.tempPassword,
      companyName: creds.companyName,
      portalOrigin: origin,
    });
    const plainTextCreds = `${creds.companyName} Driver Portal\nLogin URL: ${origin}/login\nDriver: ${creds.driverName}\nUsername: ${creds.username}\nTemp Password: ${creds.tempPassword}`;

    title = creds.isReset
      ? 'Password Reset — Driver Credentials'
      : 'Driver Account Created';

    content = (
      <div className="flex flex-col gap-gutter-md">
        <p>
          Portal credentials for{' '}
          <strong className="text-light-on-surface dark:text-dark-on-surface">
            {creds.driverName}
          </strong>{' '}
          ({creds.assignedVehicle}). Share these details so the driver can sign in at{' '}
          <span className="font-mono text-mono-sm">/login</span>.
        </p>

        <div className="p-gutter-lg rounded-lg bg-light-inverse-surface dark:bg-dark-surface-container-highest text-light-inverse-on-surface dark:text-dark-on-surface flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="text-body-sm opacity-75">Username</span>
            <span className="font-mono text-title-md">{creds.username}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-sm opacity-75">Temporary Password</span>
            <span className="font-mono text-title-md">{creds.tempPassword}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-sm opacity-75">Mobile</span>
            <span className="font-body text-body-sm">{creds.mobile}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(plainTextCreds).catch(() => {});
              }
              setCopiedCreds(true);
            }}
            className="px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md flex items-center justify-center gap-gutter-xs hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {copiedCreds ? 'check' : 'content_copy'}
            </span>
            <span>{copiedCreds ? 'Copied!' : 'Copy Credentials'}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-gutter-md py-gutter-sm rounded-md bg-light-success dark:bg-dark-success text-light-on-success dark:text-dark-on-success font-label text-label-md flex items-center justify-center gap-gutter-xs hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              share
            </span>
            <span>Share via WhatsApp</span>
          </a>
        </div>
      </div>
    );

    footer = (
      <button
        type="button"
        onClick={() => {
          onClose();
          if (onNavigateOffice) onNavigateOffice('/office/drivers');
        }}
        className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
      >
        View Driver Management
      </button>
    );
  } else if (sheet.type === 'trip-detail') {
    const trip = state.trips.find((t) => t.id === sheet.tripId) || state.trips[0];
    title = `Trip #${trip.bookingCode} Telemetry`;
    content = (
      <div className="flex flex-col gap-gutter-md">
        <p>
          <strong className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
            {trip.vehicleReg}
          </strong>{' '}
          • {trip.origin} → {trip.destination} ({trip.distanceKm} km) • Driver:{' '}
          {trip.driverName}
        </p>
        <p className="text-body-sm">{trip.telemetryNote}</p>
        <div className="grid grid-cols-2 gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-body-sm">
          <div>
            <span className="block opacity-75">Consignee</span>
            <span className="font-title text-light-on-surface dark:text-dark-on-surface">
              {trip.consignee}
            </span>
          </div>
          <div>
            <span className="block opacity-75">Freight + GST</span>
            <span className="font-title tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatINR(trip.totalPayable)}
            </span>
          </div>
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Update Live Status
          </label>
          <select
            value={trip.status}
            onChange={(e) =>
              onUpdateTripStatus(trip.id, e.target.value as TripStatus)
            }
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="On Time">On Time</option>
            <option value="Toll Delay">Toll Delay</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Loading at Dock 3">Loading at Dock 3</option>
            <option value="Breakdown">Breakdown</option>
            <option value="Delivered">Delivered</option>
          </select>
        </div>
      </div>
    );
  } else if (sheet.type === 'invoice-preview') {
    const inv =
      state.invoices.find((i) => i.id === sheet.invoiceId) || state.invoices[0];
    title = `GST Tax Invoice #${inv.invoiceNumber}`;
    content = (
      <div className="flex flex-col gap-gutter-md">
        <p>
          Billed to{' '}
          <strong className="text-light-on-surface dark:text-dark-on-surface">
            {inv.customer}
          </strong>{' '}
          (<span className="font-mono text-mono-sm">{inv.gstin}</span>) • Issued{' '}
          {inv.issuedDate}
        </p>
        <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high flex flex-col gap-gutter-xs text-body-sm">
          <div className="flex justify-between">
            <span>Taxable Freight + Toll</span>
            <span className="tabular-nums">{formatINR(inv.freightPlusToll)}</span>
          </div>
          {inv.gstType === 'intra' ? (
            <>
              <div className="flex justify-between">
                <span>CGST (6%)</span>
                <span className="tabular-nums">{formatINR(inv.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST (6%)</span>
                <span className="tabular-nums">{formatINR(inv.sgst)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span>IGST (12%)</span>
              <span className="tabular-nums">{formatINR(inv.igst)}</span>
            </div>
          )}
          <div className="flex justify-between font-title text-title-md pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface">
            <span>Total Invoice Value</span>
            <span className="tabular-nums">{formatINR(inv.total)}</span>
          </div>
          <div className="flex justify-between text-body-sm">
            <span>Paid Amount</span>
            <span className="tabular-nums">{formatINR(inv.paidAmount || 0)}</span>
          </div>
          <div className="flex justify-between text-body-sm font-title text-light-on-surface dark:text-dark-on-surface">
            <span>Balance Due</span>
            <span className="tabular-nums">
              {formatINR(Math.max(0, inv.total - (inv.paidAmount || 0)))}
            </span>
          </div>
        </div>
        {inv.status !== 'Paid' && (
          <div className="flex flex-col gap-gutter-xs">
            <label className="block font-label text-label-sm">
              Record Payment Amount (INR)
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, inv.total - (inv.paidAmount || 0))}
              value={partialPayAmount}
              onChange={(e) => setPartialPayAmount(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
        )}
      </div>
    );
    const balanceRemaining = Math.max(0, inv.total - (inv.paidAmount || 0));
    footer = (
      <>
        {inv.status !== 'Paid' && (
          <>
            <button
              type="button"
              disabled={isSubmitting || Number(partialPayAmount || 0) <= 0}
              onClick={async () => {
                setIsSubmitting(true);
                try {
                  await onRecordInvoicePayment(
                    inv.id,
                    Number(partialPayAmount || 0)
                  );
                  onClose();
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Record Partial'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                setIsSubmitting(true);
                try {
                  await onRecordInvoicePayment(inv.id, balanceRemaining);
                  onClose();
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Mark Full Paid'}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => printInvoiceReceiptPdf(inv, state.company)}
          className="px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
        >
          Print / PDF Receipt
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
        >
          Done
        </button>
      </>
    );
  } else if (sheet.type === 'fuel-entry') {
    title = 'Log Diesel Fill';
    const litersNum = Math.max(1, Number(fuelLiters || 0));
    const prevFuel = state.fuelLogs.find(
      (f) => f.vehicleReg === fuelVehicle && f.odometerKm
    );
    const prevDuty = state.dutyLogs.find((d) => d.vehicleReg === fuelVehicle);
    const previousOdoKm = prevFuel?.odometerKm ?? prevDuty?.endKm ?? 0;
    const currentOdoNum = Math.max(0, Number(fuelOdoKm || 0));
    const computedDist =
      previousOdoKm > 0
        ? Math.max(0, currentOdoNum - previousOdoKm)
        : currentOdoNum;
    const previewKmL = (Math.max(0, computedDist) / litersNum).toFixed(2);

    content = (
      <form
        id="fuel-entry-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!fuelVehicle || currentOdoNum <= 0) return;
          setIsSubmitting(true);
          try {
            await onAddFuelLog({
              vehicleReg: fuelVehicle,
              liters: litersNum,
              fuelCost: Math.max(0, Number(fuelCost || 0)),
              odometerKm: currentOdoNum,
              distanceCovered: Math.max(1, computedDist),
            });
            onClose();
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
      >
        <div className="sm:col-span-2">
          <label className="block font-label text-label-sm mb-gutter-xs">
            Vehicle
          </label>
          <select
            value={fuelVehicle}
            onChange={(e) => {
              const nextVeh = e.target.value;
              setFuelVehicle(nextVeh);
              const pf = state.fuelLogs.find(
                (f) => f.vehicleReg === nextVeh && f.odometerKm
              );
              const pd = state.dutyLogs.find((d) => d.vehicleReg === nextVeh);
              const pk = pf?.odometerKm ?? pd?.endKm ?? 0;
              setFuelOdoKm(pk > 0 ? String(pk + 350) : '');
            }}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
          >
            {state.vehicles.map((v) => (
              <option key={v.id} value={v.regNumber}>
                {v.regNumber} — {v.type}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Diesel Liters
          </label>
          <input
            type="number"
            min={1}
            required
            value={fuelLiters}
            onChange={(e) => setFuelLiters(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Fuel Cost (INR)
          </label>
          <input
            type="number"
            min={1}
            required
            value={fuelCost}
            onChange={(e) => setFuelCost(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-label text-label-sm mb-gutter-xs">
            Current Odometer Reading (km)
          </label>
          <input
            type="number"
            min={Math.max(1, previousOdoKm)}
            required
            placeholder="Enter meter km reading"
            value={fuelOdoKm}
            onChange={(e) => setFuelOdoKm(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
          />
          <p className="font-body text-body-sm mt-gutter-xs">
            Previous Odo: <strong className="tabular-nums">{formatKm(previousOdoKm)}</strong> ·
            Run: <strong className="tabular-nums">{formatKm(computedDist)}</strong> ·
            Mileage:{' '}
            <strong className="tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {previewKmL} km/L
            </strong>
          </p>
        </div>
      </form>
    );
    footer = (
      <>
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="fuel-entry-form"
          disabled={isSubmitting || !fuelVehicle}
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
        >
          {isSubmitting ? 'Saving Fuel Log...' : 'Save Fuel Log'}
        </button>
      </>
    );
  } else if (sheet.type === 'odometer-update') {
    title = 'Update Odometer Reading';
    const matchingDuty = state.dutyLogs.find((d) => d.vehicleReg === odoVehicle);

    content = (
      <form
        id="odometer-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setIsSubmitting(true);
          try {
            await onUpdateOdometer({
              vehicleReg: odoVehicle,
              endKm: Number(odoEndKm || 0),
              markCompleted: odoMarkDone,
            });
            onClose();
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="flex flex-col gap-gutter-md"
      >
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Vehicle
          </label>
          <select
            value={odoVehicle}
            onChange={(e) => {
              const reg = e.target.value;
              setOdoVehicle(reg);
              const d = state.dutyLogs.find((item) => item.vehicleReg === reg);
              if (d) setOdoEndKm(String(d.endKm + 25));
            }}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
          >
            {state.vehicles.map((v) => (
              <option key={v.id} value={v.regNumber}>
                {v.regNumber}
              </option>
            ))}
          </select>
        </div>

        {matchingDuty && (
          <p className="font-body text-body-sm">
            Current Start KM:{' '}
            <strong className="tabular-nums">
              {formatKm(matchingDuty.startKm)}
            </strong>
          </p>
        )}

        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Closing / Current Odometer (km)
          </label>
          <input
            type="number"
            min={0}
            required
            value={odoEndKm}
            onChange={(e) => setOdoEndKm(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <label className="flex items-center gap-gutter-sm font-body text-body-sm cursor-pointer">
          <input
            type="checkbox"
            checked={odoMarkDone}
            onChange={(e) => setOdoMarkDone(e.target.checked)}
            className="rounded border-light-outline-variant"
          />
          <span>Mark duty shift as Completed</span>
        </label>
      </form>
    );
    footer = (
      <>
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="odometer-form"
          disabled={isSubmitting || !odoVehicle}
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
        >
          {isSubmitting ? 'Saving Odometer...' : 'Save Odometer'}
        </button>
      </>
    );
  } else if (sheet.type === 'add-lead') {
    title = 'New Freight Inquiry Lead';
    content = (
      <form
        id="add-lead-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!leadCompany.trim()) return;
          setIsSubmitting(true);
          try {
            await onAddLead({
              company: leadCompany.trim(),
              route: leadRoute.trim(),
              source: leadSource,
              estimatedValue: Number(leadValue || 0),
              stage: 'New',
              contactPerson: leadContact.trim() || 'Operations Desk',
              phone: leadPhone.trim(),
            });
            onClose();
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
      >
        <div className="sm:col-span-2">
          <label className="block font-label text-label-sm mb-gutter-xs">
            Company Name
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Sundaram Fasteners Ltd."
            value={leadCompany}
            onChange={(e) => setLeadCompany(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Corridor Route
          </label>
          <input
            type="text"
            required
            value={leadRoute}
            onChange={(e) => setLeadRoute(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Lead Source
          </label>
          <select
            value={leadSource}
            onChange={(e) => setLeadSource(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="Meta Ads">Meta Ads</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Google Form">Google Form</option>
            <option value="Website">Website</option>
            <option value="Direct Call">Direct Call</option>
          </select>
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Est. Freight Value (INR)
          </label>
          <input
            type="number"
            min={0}
            required
            value={leadValue}
            onChange={(e) => setLeadValue(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Contact Person
          </label>
          <input
            type="text"
            placeholder="Name"
            value={leadContact}
            onChange={(e) => setLeadContact(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-label text-label-sm mb-gutter-xs">
            Phone Number
          </label>
          <input
            type="tel"
            value={leadPhone}
            onChange={(e) => setLeadPhone(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
      </form>
    );
    footer = (
      <>
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="add-lead-form"
          disabled={isSubmitting}
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
        >
          {isSubmitting ? 'Adding Lead...' : 'Add Lead'}
        </button>
      </>
    );
  } else if (sheet.type === 'add-vehicle') {
    title = 'Register Fleet Vehicle';
    content = (
      <form
        id="add-vehicle-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!vehReg.trim()) return;
          setIsSubmitting(true);
          try {
            await onAddVehicle({
              regNumber: vehReg.trim().toUpperCase(),
              type: vehType,
              assignedDriver: vehDriver,
              fcExpiry: vehFc,
              permitExpiry: vehPermit,
              insuranceExpiry: vehIns,
            });
            onClose();
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
      >
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Registration Number
          </label>
          <input
            type="text"
            required
            value={vehReg}
            onChange={(e) => setVehReg(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            Vehicle Type
          </label>
          <input
            type="text"
            required
            value={vehType}
            onChange={(e) => setVehType(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-label text-label-sm mb-gutter-xs">
            Assigned Driver
          </label>
          <select
            value={vehDriver}
            onChange={(e) => setVehDriver(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="Unassigned">Unassigned</option>
            {state.drivers.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            FC Expiry
          </label>
          <input
            type="date"
            value={vehFc}
            onChange={(e) => setVehFc(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
        <div>
          <label className="block font-label text-label-sm mb-gutter-xs">
            National Permit Expiry
          </label>
          <input
            type="date"
            value={vehPermit}
            onChange={(e) => setVehPermit(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
          />
        </div>
      </form>
    );
    footer = (
      <>
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="add-vehicle-form"
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
        >
          Register Unit
        </button>
      </>
    );
  } else if (sheet.type === 'vehicle-detail') {
    const v =
      state.vehicles.find((item) => item.id === sheet.vehicleId) ||
      state.vehicles[0];
    title = `${v.regNumber} — Compliance`;
    content = (
      <div className="flex flex-col gap-gutter-md">
        <p>
          <strong className="text-light-on-surface dark:text-dark-on-surface">
            {v.type}
          </strong>{' '}
          • Assigned Driver: {v.assignedDriver}
        </p>
        <div className="grid grid-cols-3 gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-body-sm">
          <div>
            <span className="block opacity-75">FC Expiry</span>
            <span className="font-mono">{v.fcExpiry}</span>
          </div>
          <div>
            <span className="block opacity-75">Permit Expiry</span>
            <span className="font-mono">{v.permitExpiry}</span>
          </div>
          <div>
            <span className="block opacity-75">Insurance</span>
            <span className="font-mono">{v.insuranceExpiry}</span>
          </div>
        </div>
        <p className="text-body-sm">{v.complianceNote}</p>
      </div>
    );
    footer = (
      <>
        {v.status !== 'Active' && (
          <button
            type="button"
            onClick={() => {
              onRenewVehicleDoc(v.id);
              onClose();
            }}
            className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
          >
            Mark Compliance Renewed
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
        >
          Done
        </button>
      </>
    );
  } else if (sheet.type === 'expiry-action') {
    const alert = state.expiryAlerts.find((a) => a.id === sheet.alertId);
    if (alert) {
      title = `Compliance Renewal — ${alert.subject}`;
      content = (
        <div className="flex flex-col gap-gutter-sm">
          <p>
            Document:{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {alert.documentName}
            </strong>
          </p>
          <p className="text-body-sm">
            Current urgency: {alert.urgencyLabel}. Confirm once RTO renewal
            receipt or Parivahan e-FC upload is verified.
          </p>
        </div>
      );
      footer = (
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onResolveExpiryAlert(alert.id);
              onClose();
            }}
            className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Mark Renewed
          </button>
        </>
      );
    }
  } else if (sheet.type === 'integration-config') {
    const integration = state.integrations.find(
      (i) => i.id === sheet.integrationId
    );
    if (integration) {
      title = `${integration.name} Configuration`;
      content = (
        <div className="flex flex-col gap-gutter-sm">
          <p>{integration.description}</p>
          <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high font-mono text-mono-sm">
            {integration.endpointHint}
          </div>
          <p className="text-body-sm">
            Status:{' '}
            {integration.enabled
              ? `Connected (${integration.lastSynced})`
              : 'Paused'}
          </p>
        </div>
      );
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-light-primary/50 dark:bg-dark-background/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-xl sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg shadow-xl">
        <div
          className="w-12 h-1.5 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto sm:hidden"
          aria-hidden="true"
        />
        <header className="flex items-center justify-between gap-gutter-md">
          <h3 id="sheet-title" className="font-headline text-headline-sm">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-gutter-xs rounded-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {content}
        </div>

        <footer className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          {footer}
        </footer>
      </div>
    </div>
  );
};
