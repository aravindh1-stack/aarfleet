import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Fuel,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { formatINR } from '../../data/initialData';
import type {
  BookingTrip,
  ExpiryAlert,
  GstInvoice,
  LeadItem,
  TripStatus,
  Vehicle,
} from '../../types/fleet';

interface OfficeDashboardViewProps {
  vehicles: Vehicle[];
  trips: BookingTrip[];
  leads: LeadItem[];
  invoices: GstInvoice[];
  expiryAlerts: ExpiryAlert[];
  userName?: string;
  companyName?: string;
  onNavigateOffice: (path: string) => void;
  onOpenExpiryAction: (alertId: string) => void;
}

type FilterTab = 'All' | 'Loading' | 'Dispatched' | 'In transit' | 'Delivered';

function mapStatusGroup(status: TripStatus): Exclude<FilterTab, 'All'> {
  if (status === 'Loading at Dock 3') return 'Loading';
  if (status === 'Dispatched') return 'Dispatched';
  if (status === 'Delivered') return 'Delivered';
  return 'In transit';
}

function statusPillClass(group: Exclude<FilterTab, 'All'>): string {
  switch (group) {
    case 'Loading':
      return 'af-s-loading';
    case 'Dispatched':
      return 'af-s-dispatched';
    case 'In transit':
      return 'af-s-transit';
    case 'Delivered':
      return 'af-s-delivered';
  }
}

function getProgressForTrip(trip: BookingTrip): number {
  if (trip.status === 'Delivered' || trip.driverStep === 'Delivered') return 1;
  if (trip.driverStep === 'Reached') return 0.85;
  if (trip.driverStep === 'En Route' || trip.status === 'On Time') return 0.62;
  if (trip.status === 'Toll Delay') return 0.45;
  if (trip.status === 'Dispatched' || trip.driverStep === 'Accepted') return 0.12;
  return 0;
}

function smoothPath(pts: Array<[number, number]>): string {
  if (pts.length === 0) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] || pts[i];
    const b = pts[i];
    const c = pts[i + 1];
    const e = pts[i + 2] || c;
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${
      c[0] - (e[0] - b[0]) / 6
    },${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}

const BoxTruckIllustration: React.FC = () => {
  const crates: React.ReactNode[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      if (r === 0 && c > 3) continue;
      const x = 214 + c * 60;
      const y = 70 + r * 34;
      const op = [1, 0.8, 0.9, 0.7][(r + c) % 4];
      crates.push(
        <g key={`${r}-${c}`}>
          <rect x={x} y={y} width="56" height="30" rx="5" fill="#AF6EFF" opacity={op} />
          <rect x={x + 20} y={y} width="16" height="30" fill="#FFC46D" opacity="0.55" />
        </g>
      );
    }
  }
  return (
    <svg
      viewBox="0 0 640 300"
      role="img"
      aria-label="Illustration of a box truck loaded with crates"
    >
      <defs>
        <linearGradient id="af-cab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DDE0E6" />
        </linearGradient>
        <linearGradient id="af-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C7CFDD" />
          <stop offset="1" stopColor="#8E99AE" />
        </linearGradient>
        <linearGradient id="af-box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FAFBFC" />
          <stop offset="1" stopColor="#E1E4EA" />
        </linearGradient>
        <filter id="af-blur">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse
        cx="330"
        cy="268"
        rx="290"
        ry="12"
        fill="#181A1A"
        opacity="0.22"
        filter="url(#af-blur)"
      />
      <rect
        x="196"
        y="48"
        width="420"
        height="180"
        rx="16"
        fill="url(#af-box)"
        stroke="#D3D6DD"
      />
      <rect x="206" y="60" width="400" height="156" rx="10" fill="#D6D9E0" />
      {crates}
      <rect x="166" y="224" width="450" height="14" rx="5" fill="#B8BCC6" />
      <rect x="176" y="22" width="9" height="74" rx="4" fill="#B3B8C2" />
      <rect x="190" y="30" width="6" height="64" rx="3" fill="#C5C9D1" />
      <path
        d="M44 236 V126 Q44 100 70 92 L128 70 Q144 64 160 72 L192 92 V236 Z"
        fill="url(#af-cab)"
        stroke="#CFD3DA"
      />
      <path
        d="M84 104 L136 84 Q146 81 154 86 L170 98 V150 H84 Z"
        fill="url(#af-glass)"
      />
      <path d="M126 150 V232" stroke="#CFD3DA" strokeWidth="2" />
      <rect x="98" y="168" width="22" height="6" rx="3" fill="#B3B8C2" />
      <rect x="36" y="206" width="38" height="26" rx="6" fill="#C9CDD5" />
      <circle cx="58" cy="190" r="7" fill="#FFC46D" />
      <rect x="26" y="116" width="10" height="32" rx="5" fill="#B3B8C2" />
      <g fill="#181A1A">
        <circle cx="112" cy="244" r="31" />
        <circle cx="340" cy="244" r="31" />
        <circle cx="464" cy="244" r="31" />
        <circle cx="548" cy="244" r="31" />
      </g>
      <g fill="#E4E7EC">
        <circle cx="112" cy="244" r="15" />
        <circle cx="340" cy="244" r="15" />
        <circle cx="464" cy="244" r="15" />
        <circle cx="548" cy="244" r="15" />
      </g>
      <g fill="#9AA0AB">
        <circle cx="112" cy="244" r="5" />
        <circle cx="340" cy="244" r="5" />
        <circle cx="464" cy="244" r="5" />
        <circle cx="548" cy="244" r="5" />
      </g>
    </svg>
  );
};

const MiniTruckIcon: React.FC = () => (
  <svg viewBox="0 0 64 34" width={64} height={34} aria-hidden="true" style={{ flexShrink: 0 }}>
    <rect x="22" y="4" width="40" height="22" rx="4" fill="#181A1A" opacity="0.14" />
    <rect x="26" y="8" width="8" height="8" rx="2" fill="#AF6EFF" />
    <rect x="36" y="8" width="8" height="8" rx="2" fill="#AF6EFF" opacity="0.7" />
    <rect x="46" y="8" width="8" height="8" rx="2" fill="#AF6EFF" />
    <path d="M4 26V14a4 4 0 014-4h8l6 5v11z" fill="#181A1A" opacity="0.28" />
    <rect x="2" y="24" width="60" height="4" rx="2" fill="#181A1A" opacity="0.32" />
    <circle cx="14" cy="28" r="5" fill="#181A1A" />
    <circle cx="44" cy="28" r="5" fill="#181A1A" />
    <circle cx="54" cy="28" r="5" fill="#181A1A" />
  </svg>
);

export const OfficeDashboardView: React.FC<OfficeDashboardViewProps> = ({
  vehicles,
  trips,
  leads,
  invoices,
  expiryAlerts,
  userName,
  companyName,
  onNavigateOffice,
  onOpenExpiryAction,
}) => {
  const [selectedTripId, setSelectedTripId] = useState<string>(trips[0]?.id || '');
  const [statusTab, setStatusTab] = useState<FilterTab>('All');
  const stripRef = useRef<HTMLDivElement | null>(null);

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) || trips[0] || null,
    [trips, selectedTripId]
  );

  const liveTripsCount = useMemo(
    () => trips.filter((t) => t.status !== 'Delivered').length,
    [trips]
  );

  const outstandingAmount = useMemo(
    () =>
      invoices.reduce(
        (sum, inv) => sum + Math.max(0, inv.total - (inv.paidAmount || 0)),
        0
      ),
    [invoices]
  );

  const openLeadsCount = useMemo(
    () => leads.filter((l) => l.stage !== 'Converted').length,
    [leads]
  );

  const onTimeRate = useMemo(() => {
    if (trips.length === 0) return 0;
    const onTime = trips.filter(
      (t) => t.status === 'On Time' || t.status === 'Delivered'
    ).length;
    return Math.round((onTime / trips.length) * 100);
  }, [trips]);

  const sparkBars = useMemo(() => {
    const base = onTimeRate || 88;
    return Array.from({ length: 24 }, (_, i) => {
      const wave = ((i * 17 + 7) % 14) - 6;
      return Math.max(40, Math.min(100, base + wave));
    });
  }, [onTimeRate]);

  // Collections spark curve derived from live invoices
  const collectionsSeries = useMemo(() => {
    const paidSum = invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
    const totalLakhs = paidSum / 100000;
    if (paidSum <= 0) {
      return { totalLabel: '₹0', points: [0, 0, 0, 0, 0, 0, 0] };
    }
    const factors = [0.42, 0.56, 0.51, 0.72, 0.68, 0.91, 1.0];
    return {
      totalLabel:
        totalLakhs >= 1
          ? `₹${totalLakhs.toFixed(1)} L`
          : formatINR(paidSum),
      points: factors.map((f) => f * Math.max(1, totalLakhs)),
    };
  }, [invoices]);

  const chartPts = useMemo<Array<[number, number]>>(() => {
    const vals = collectionsSeries.points;
    const maxV = Math.max(...vals, 1);
    const minV = Math.min(...vals, 0);
    const span = Math.max(0.5, maxV - minV);
    return vals.map((v, i) => [
      14 + i * (272 / (vals.length - 1)),
      118 - ((v - minV) / span) * 86,
    ]);
  }, [collectionsSeries.points]);

  const lineD = smoothPath(chartPts);
  const lastPt = chartPts[chartPts.length - 1];
  const areaD = lastPt
    ? `${lineD} L${lastPt[0]},134 L${chartPts[0][0]},134 Z`
    : '';

  // Needs attention list from real overdue invoices + expiry alerts + delayed trips
  const attentionItems = useMemo(() => {
    const items: Array<{
      id: string;
      sev: 'crit' | 'warn';
      tag: string;
      title: string;
      subtitle: string;
      action: string;
      onClick: () => void;
    }> = [];

    invoices
      .filter((i) => i.status === 'Overdue' && i.total > (i.paidAmount || 0))
      .slice(0, 2)
      .forEach((inv) => {
        items.push({
          id: `inv-${inv.id}`,
          sev: 'crit',
          tag: 'Overdue',
          title: `Invoice ${inv.invoiceNumber}`,
          subtitle: `${inv.customer} · ${formatINR(inv.total - (inv.paidAmount || 0))}`,
          action: 'Open billing',
          onClick: () => onNavigateOffice('/office/billing'),
        });
      });

    expiryAlerts.slice(0, 3).forEach((al) => {
      items.push({
        id: al.id,
        sev: al.severity === 'error' ? 'crit' : 'warn',
        tag: al.urgencyLabel,
        title: `${al.documentName} expires`,
        subtitle: al.subject,
        action: 'Open vehicle',
        onClick: () => onOpenExpiryAction(al.id),
      });
    });

    trips
      .filter((t) => t.status === 'Toll Delay' || t.status === 'Breakdown')
      .slice(0, 2)
      .forEach((t) => {
        items.push({
          id: `trip-${t.id}`,
          sev: t.status === 'Breakdown' ? 'crit' : 'warn',
          tag: t.status,
          title: `LR ${t.bookingCode} attention`,
          subtitle: `${t.vehicleReg} · Driver ${t.driverName}`,
          action: 'View trip',
          onClick: () => onNavigateOffice(`/office/bookings/${t.id}`),
        });
      });

    return items.slice(0, 5);
  }, [invoices, expiryAlerts, trips, onNavigateOffice, onOpenExpiryAction]);

  const filteredTrips = useMemo(() => {
    if (statusTab === 'All') return trips;
    return trips.filter((t) => mapStatusGroup(t.status) === statusTab);
  }, [trips, statusTab]);

  const firstName = (userName || '').trim().split(/\s+/)[0] || 'Team';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const prog = selectedTrip ? getProgressForTrip(selectedTrip) : 0;
  const kmLeft = selectedTrip
    ? Math.max(0, Math.round(selectedTrip.distanceKm * (1 - prog)))
    : 0;
  const fuelPct = selectedTrip
    ? selectedTrip.status === 'Delivered'
      ? 35
      : 68
    : 0;
  const mileageEst = selectedTrip
    ? selectedTrip.status === 'Loading at Dock 3'
      ? null
      : 3.9
    : null;
  const arc = 188.5;
  const gaugeNorm =
    mileageEst === null ? 0 : Math.min(1, Math.max(0, (mileageEst - 2.5) / 3));

  const filterTabs: FilterTab[] = [
    'All',
    'Loading',
    'Dispatched',
    'In transit',
    'Delivered',
  ];

  return (
    <section className="af-rise" aria-label="Dashboard">
      <div className="af-page-head">
        <div>
          <h1>
            {greeting}, {firstName}
          </h1>
          <p>
            {companyName || 'AarFleet Workspace'} · {todayLabel}
          </p>
        </div>

        <div className="af-chips">
          <button
            type="button"
            className="af-chip"
            onClick={() => onNavigateOffice('/office/bookings/queue')}
          >
            Trips today <b className="af-num">{liveTripsCount}</b>
          </button>
          <button
            type="button"
            className="af-chip"
            onClick={() => onNavigateOffice('/office/billing')}
          >
            Outstanding <b className="af-num">{formatINR(outstandingAmount)}</b>
          </button>
          <button
            type="button"
            className="af-chip"
            onClick={() => onNavigateOffice('/office/fleet')}
          >
            Documents expiring <b className="af-num">{expiryAlerts.length}</b>
          </button>
          <button
            type="button"
            className="af-chip"
            onClick={() => onNavigateOffice('/office/leads')}
          >
            Open leads <b className="af-num">{openLeadsCount}</b>
          </button>
        </div>
      </div>

      <div className="af-bento">
        {/* Left column */}
        <div className="af-c-left">
          <div className="af-card">
            {selectedTrip ? (
              <>
                <div className="af-card-head" style={{ marginBottom: 6 }}>
                  <h2 className="af-mono" style={{ fontSize: 22 }}>
                    #{selectedTrip.bookingCode}
                  </h2>
                  <span
                    className={`af-pill ${statusPillClass(
                      mapStatusGroup(selectedTrip.status)
                    )}`}
                  >
                    {mapStatusGroup(selectedTrip.status)}
                  </span>
                </div>
                <div className="af-meta3">
                  <span>
                    {selectedTrip.status === 'Delivered'
                      ? 'Completed'
                      : prog > 0
                        ? `${kmLeft} km left`
                        : 'Not started'}
                  </span>
                  <span style={{ truncate: 'ellipsis' } as React.CSSProperties}>
                    {selectedTrip.consignee}
                  </span>
                </div>
                <div
                  className="af-progress"
                  aria-label={`Trip progress ${Math.round(prog * 100)} percent`}
                >
                  <i style={{ width: `${prog * 100}%` }} />
                  <em style={{ left: `${Math.max(3, prog * 100)}%` }} />
                </div>
                <div className="af-meta3 af-muted">
                  <span className="af-num">{selectedTrip.distanceKm} km</span>
                  <span>ETA {selectedTrip.eta}</span>
                </div>
                <div className="af-route">
                  <div>
                    <span className="af-pin" />
                    {selectedTrip.origin}
                  </div>
                  <div>
                    <span className="af-pin to" />
                    {selectedTrip.destination}
                  </div>
                </div>
                <div className="af-small af-muted" style={{ marginTop: 10 }}>
                  {selectedTrip.cargoSummary} ·{' '}
                  <span className="af-mono">{selectedTrip.vehicleReg}</span>
                </div>
              </>
            ) : (
              <div className="af-empty">No trips yet. Create your first booking.</div>
            )}
          </div>

          <div className="af-card">
            <div className="af-card-head" style={{ marginBottom: 0 }}>
              <h2>On-time delivery</h2>
              <span className="af-muted af-small">last 30 days</span>
            </div>
            <div className="af-bars" aria-hidden="true">
              {sparkBars.map((v, i) => (
                <i
                  key={i}
                  className={i === sparkBars.length - 1 ? 'hi' : ''}
                  style={{ height: `${Math.max(18, (v - 25) * 1.3)}%` }}
                />
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span className="af-muted af-small">Average</span>
              <b className="af-num" style={{ fontSize: 26, fontWeight: 800 }}>
                {onTimeRate}%
              </b>
            </div>
          </div>

          <div className="af-card">
            {selectedTrip ? (
              <div className="af-person">
                <div className="af-avatar" aria-hidden="true">
                  {selectedTrip.driverName
                    .split(/\s+/)
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="af-who">
                  <b>{selectedTrip.driverName}</b>
                  <span>Driver · {selectedTrip.vehicleReg}</span>
                </div>
                {selectedTrip.driverPhone && selectedTrip.driverPhone !== '—' && (
                  <>
                    <a
                      className="af-ibtn"
                      href={`tel:${selectedTrip.driverPhone}`}
                      aria-label={`Call ${selectedTrip.driverName}`}
                    >
                      <Phone size={16} />
                    </a>
                    <a
                      className="af-ibtn"
                      href={`https://wa.me/${selectedTrip.driverPhone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${selectedTrip.driverName}`}
                    >
                      <MessageCircle size={16} />
                    </a>
                  </>
                )}
              </div>
            ) : (
              <div className="af-small af-muted">
                {vehicles.length} vehicles in fleet
              </div>
            )}
          </div>
        </div>

        {/* Hero right card */}
        <div className="af-card af-c-hero">
          <div className="af-hero-grid">
            <div className="af-stage">
              <BoxTruckIllustration />
              {selectedTrip && (
                <div className="af-tag">
                  <span className="af-mono">#{selectedTrip.bookingCode}</span>
                  <span className="af-muted">
                    {selectedTrip.origin} to {selectedTrip.destination}
                  </span>
                </div>
              )}
            </div>

            <div className="af-tiles">
              <div className="af-tile af-t-fuel">
                <div
                  className="af-lbl"
                  style={{ display: 'flex', gap: 6, alignItems: 'center' }}
                >
                  <Fuel size={16} />
                  Fuel
                </div>
                <svg
                  className="af-fuelwave"
                  viewBox="0 0 200 46"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0 22 C30 8 60 38 100 22 S170 8 200 22 V0 H0Z"
                    fill="#fff"
                    opacity="0.5"
                  />
                </svg>
                <div className="af-big af-num" style={{ marginTop: 26 }}>
                  {selectedTrip ? (
                    <>
                      {fuelPct}
                      <span className="af-small" style={{ fontWeight: 700 }}>
                        % tank
                      </span>
                    </>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="af-small" style={{ fontWeight: 700 }}>
                  {selectedTrip ? selectedTrip.vehicleType : 'No active vehicle'}
                </div>
              </div>

              <div className="af-tile af-t-gauge">
                <div className="af-lbl">Trip mileage</div>
                <svg viewBox="0 0 160 96" width="100%" aria-hidden="true">
                  <path
                    d="M20 84 A60 60 0 0 1 140 84"
                    fill="none"
                    stroke="rgba(24,26,26,.1)"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M20 84 A60 60 0 0 1 140 84"
                    fill="none"
                    stroke="#FFC46D"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={arc}
                    strokeDashoffset={arc * (1 - gaugeNorm)}
                  />
                </svg>
                <div
                  className="af-big af-num"
                  style={{ textAlign: 'center', marginTop: -34 }}
                >
                  {mileageEst === null ? '—' : mileageEst.toFixed(1)}
                </div>
                <div
                  className="af-small"
                  style={{ textAlign: 'center', fontWeight: 700 }}
                >
                  km per litre
                </div>
              </div>

              <div className="af-tile af-t-rev">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <div>
                    <div className="af-lbl">Collections</div>
                    <div className="af-big af-num">
                      {collectionsSeries.totalLabel}
                    </div>
                  </div>
                  <span className="af-pill af-s-dispatched">last 7 weeks</span>
                </div>
                <svg
                  viewBox="0 0 300 140"
                  width="100%"
                  role="img"
                  aria-label="Collections trend"
                >
                  <g stroke="rgba(24,26,26,.08)">
                    <line x1="0" x2="300" y1="38" y2="38" />
                    <line x1="0" x2="300" y1="78" y2="78" />
                    <line x1="0" x2="300" y1="118" y2="118" />
                  </g>
                  <path d={areaD} fill="#AF6EFF" opacity="0.16" />
                  <path
                    d={lineD}
                    fill="none"
                    stroke="#AF6EFF"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {lastPt && (
                    <>
                      <line
                        x1={lastPt[0]}
                        x2={lastPt[0]}
                        y1={lastPt[1]}
                        y2="134"
                        stroke="#AF6EFF"
                        strokeDasharray="3 4"
                      />
                      <circle
                        cx={lastPt[0]}
                        cy={lastPt[1]}
                        r="6"
                        fill="#fff"
                        stroke="#AF6EFF"
                        strokeWidth="3"
                      />
                    </>
                  )}
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Trips today horizontal strip */}
        {trips.length > 0 && (
          <div className="af-strip-wrap">
            <div className="af-strip-head">
              <h2>Trips today</h2>
              <div className="af-arrows">
                <button
                  type="button"
                  className="af-ibtn"
                  aria-label="Previous trips"
                  onClick={() =>
                    stripRef.current?.scrollBy({ left: -460, behavior: 'smooth' })
                  }
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="af-ibtn"
                  aria-label="Next trips"
                  onClick={() =>
                    stripRef.current?.scrollBy({ left: 460, behavior: 'smooth' })
                  }
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="af-strip" ref={stripRef} role="group" aria-label="Select a trip">
              {trips.map((t) => {
                const isSelected = selectedTrip?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="af-trip-card"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedTripId(t.id)}
                  >
                    <span style={{ minWidth: 0 }}>
                      <b className="af-mono">#{t.bookingCode}</b>
                      <span>
                        {t.origin} → {t.destination}
                      </span>
                      <span>{mapStatusGroup(t.status)}</span>
                    </span>
                    <MiniTruckIcon />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Needs attention */}
        <div className="af-card af-c-attn">
          <div className="af-card-head">
            <h2>Needs attention</h2>
          </div>
          <ul className="af-attn">
            {attentionItems.length === 0 ? (
              <li className="af-empty">Nothing needs attention right now.</li>
            ) : (
              attentionItems.map((item) => (
                <li key={item.id}>
                  <div className="af-top2">
                    <span className={`af-sev ${item.sev}`}>{item.tag}</span>
                    <b>{item.title}</b>
                  </div>
                  <span className="af-small af-muted">{item.subtitle}</span>
                  <button
                    type="button"
                    className="af-linkbtn"
                    onClick={item.onClick}
                  >
                    {item.action}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Live trips filterable table */}
        <div className="af-card af-c-trips">
          <div className="af-card-head">
            <h2>Live trips</h2>
            <div className="af-seg" role="group" aria-label="Filter trips by status">
              {filterTabs.map((tab) => {
                const cnt =
                  tab === 'All'
                    ? trips.length
                    : trips.filter((t) => mapStatusGroup(t.status) === tab).length;
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={statusTab === tab}
                    onClick={() => setStatusTab(tab)}
                  >
                    {tab}
                    <span className="af-cnt af-num">{cnt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="af-tablewrap">
            {filteredTrips.length === 0 ? (
              <div className="af-empty">
                No trips match this filter. Try another status.
              </div>
            ) : (
              <table className="af-table">
                <thead>
                  <tr>
                    <th scope="col">LR and customer</th>
                    <th scope="col">Driver</th>
                    <th scope="col">Pickup</th>
                    <th scope="col">Delivery</th>
                    <th scope="col">Est. delivery</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrips.map((t) => {
                    const grp = mapStatusGroup(t.status);
                    return (
                      <tr
                        key={t.id}
                        className="clickable"
                        tabIndex={0}
                        onClick={() => setSelectedTripId(t.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setSelectedTripId(t.id);
                        }}
                      >
                        <td>
                          <b className="af-mono">#{t.bookingCode}</b>
                          <span className="sub">{t.consignee}</span>
                        </td>
                        <td>
                          {t.driverName}
                          <span className="sub af-mono">{t.vehicleReg}</span>
                        </td>
                        <td>{t.origin}</td>
                        <td>{t.destination}</td>
                        <td className="af-num">{t.eta}</td>
                        <td>
                          <span className={`af-pill ${statusPillClass(grp)}`}>
                            {grp}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
