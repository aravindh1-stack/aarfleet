import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatINR } from '../../data/initialData';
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
  LeadItem,
  LeadStage,
  TripStatus,
  Vehicle,
} from '../../types/fleet';
import { NewLoadBookingForm, type CreateBookingPayload } from './NewLoadBookingForm';

interface BookingsTripsViewProps {
  activeTab: BookingTab;
  trips: BookingTrip[];
  leads?: LeadItem[];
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
  onCreateBooking: (payload: CreateBookingPayload) => Promise<BookingTrip | void>;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => Promise<void> | void;
  onRecordAdvance: (tripId: string, additionalAdvance: number) => void;
  onMoveLeadStage?: (leadId: string, nextStage: LeadStage) => void;
  onConvertLeadToBooking?: (lead: LeadItem) => void;
  onOpenAddLead?: () => void;
  initialSection?: 'trips' | 'leads';
}

type StatusFilter = 'All' | 'Loading' | 'Dispatched' | 'In transit' | 'Delivered';

function mapStatusGroup(status: TripStatus): Exclude<StatusFilter, 'All'> {
  if (status === 'Loading at Dock 3') return 'Loading';
  if (status === 'Dispatched') return 'Dispatched';
  if (status === 'Delivered') return 'Delivered';
  return 'In transit';
}

function statusPillClass(group: Exclude<StatusFilter, 'All'>): string {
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

const LEAD_STAGES: Array<{ key: LeadStage; label: string }> = [
  { key: 'New', label: 'New' },
  { key: 'Contacted', label: 'Contacted' },
  { key: 'Quoted', label: 'Quoted' },
  { key: 'Converted', label: 'Converted' },
];

export const BookingsTripsView: React.FC<BookingsTripsViewProps> = ({
  activeTab,
  trips,
  leads = [],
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
  onMoveLeadStage,
  onConvertLeadToBooking,
  onOpenAddLead,
  initialSection = 'trips',
}) => {
  const [section, setSection] = useState<'trips' | 'leads'>(initialSection);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [query, setQuery] = useState('');
  const [advInput, setAdvInput] = useState('5000');

  const selectedTrip =
    trips.find((t) => t.id === selectedBookingId) || trips[0] || null;

  const filteredTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trips.filter((t) => {
      const grp = mapStatusGroup(t.status);
      if (statusFilter !== 'All' && grp !== statusFilter) return false;
      if (!q) return true;
      return `${t.bookingCode} ${t.consignee} ${t.vehicleReg} ${t.driverName} ${t.origin} ${t.destination}`
        .toLowerCase()
        .includes(q);
    });
  }, [trips, statusFilter, query]);

  const filterTabs: StatusFilter[] = [
    'All',
    'Loading',
    'Dispatched',
    'In transit',
    'Delivered',
  ];

  // If explicitly on /office/bookings/new, show the redesigned New Load form
  if (activeTab === 'create') {
    return (
      <section className="af-rise">
        <div className="af-page-head">
          <div>
            <h1>New booking</h1>
            <p>Fill the five required fields to create a load and generate the LR.</p>
          </div>
          <button
            type="button"
            className="af-btn af-btn-light"
            onClick={() => onNavigateOffice('/office/bookings/queue')}
          >
            Back to Bookings
          </button>
        </div>
        <NewLoadBookingForm
          trips={trips}
          vehicles={vehicles}
          drivers={drivers}
          hubs={hubs}
          company={company}
          prefillDraft={prefillDraft}
          onNavigateOffice={onNavigateOffice}
          onCreateBooking={onCreateBooking}
        />
      </section>
    );
  }

  // Trip & Bill Details (/office/bookings/:id)
  if (activeTab === 'details' && selectedTrip) {
    const balance = Math.max(0, selectedTrip.totalPayable - selectedTrip.advancePaid);
    return (
      <section className="af-rise">
        <div className="af-page-head">
          <div>
            <h1 className="af-mono">#{selectedTrip.bookingCode}</h1>
            <p>
              {selectedTrip.origin} → {selectedTrip.destination} ·{' '}
              {selectedTrip.consignee}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="af-btn af-btn-light"
              onClick={() => onNavigateOffice('/office/bookings/queue')}
            >
              All trips
            </button>
            {company && (
              <button
                type="button"
                className="af-btn af-btn-light"
                onClick={() => printLrBiltyPdf(selectedTrip, company)}
              >
                Print LR
              </button>
            )}
            <button
              type="button"
              className="af-btn af-btn-dark"
              onClick={() =>
                window.open(
                  buildCustomerWhatsAppUrl(
                    selectedTrip,
                    company?.name || 'AarFleet'
                  ),
                  '_blank',
                  'noopener,noreferrer'
                )
              }
            >
              WhatsApp update
            </button>
          </div>
        </div>

        <div className="af-two">
          <div className="af-card" style={{ display: 'grid', gap: 14 }}>
            <div className="af-card-head" style={{ marginBottom: 0 }}>
              <h2>Trip summary</h2>
              <span
                className={`af-pill ${statusPillClass(
                  mapStatusGroup(selectedTrip.status)
                )}`}
              >
                {selectedTrip.status}
              </span>
            </div>

            <div className="af-g2">
              <div>
                <div className="af-small af-muted">Vehicle</div>
                <div className="af-mono">{selectedTrip.vehicleReg}</div>
              </div>
              <div>
                <div className="af-small af-muted">Driver</div>
                <div style={{ fontWeight: 700 }}>{selectedTrip.driverName}</div>
              </div>
              <div>
                <div className="af-small af-muted">Customer GSTIN</div>
                <div className="af-mono">{selectedTrip.gstin || '—'}</div>
              </div>
              <div>
                <div className="af-small af-muted">ETA</div>
                <div>{selectedTrip.eta}</div>
              </div>
            </div>

            <div className="af-fld" style={{ maxWidth: 260 }}>
              <label htmlFor="af-trip-status">Update status</label>
              <select
                id="af-trip-status"
                value={selectedTrip.status}
                onChange={(e) =>
                  void onUpdateTripStatus(
                    selectedTrip.id,
                    e.target.value as TripStatus
                  )
                }
              >
                <option value="Loading at Dock 3">Loading at Dock 3</option>
                <option value="Dispatched">Dispatched</option>
                <option value="On Time">On Time</option>
                <option value="Toll Delay">Toll Delay</option>
                <option value="Breakdown">Breakdown</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>
          </div>

          <div className="af-card" style={{ display: 'grid', gap: 12 }}>
            <h2>Billing &amp; advance</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="af-muted">Base freight</span>
              <span className="af-num">{formatINR(selectedTrip.baseFreight)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="af-muted">FASTag toll</span>
              <span className="af-num">{formatINR(selectedTrip.fastagToll)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="af-muted">GST</span>
              <span className="af-num">{formatINR(selectedTrip.gstAmount)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 10,
                borderTop: '1px solid var(--line)',
                fontWeight: 800,
                fontSize: 18,
              }}
            >
              <span>Total payable</span>
              <span className="af-num">{formatINR(selectedTrip.totalPayable)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="af-muted">Advance paid</span>
              <span className="af-num">{formatINR(selectedTrip.advancePaid)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="af-muted">Balance due</span>
              <b className="af-num">{formatINR(balance)}</b>
            </div>
            {balance > 0 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <div className="af-rs" style={{ flex: 1 }}>
                  <span>₹</span>
                  <input
                    type="number"
                    min={1}
                    value={advInput}
                    onChange={(e) => setAdvInput(e.target.value)}
                    style={{
                      height: 44,
                      width: '100%',
                      border: '1px solid var(--field-line)',
                      borderRadius: '0 12px 12px 0',
                      padding: '0 12px',
                      background: '#fff',
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="af-btn af-btn-dark"
                  onClick={() =>
                    onRecordAdvance(selectedTrip.id, Number(advInput || 0))
                  }
                >
                  Record advance
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Main /office/bookings view — Trips table | Leads 4-column Kanban board
  return (
    <section className="af-rise" aria-label="Bookings and trips">
      <div className="af-page-head">
        <div>
          <h1>Bookings and trips</h1>
          <p>Create a load, track its status, and turn quotes into bookings.</p>
        </div>

        <div className="af-seg" role="group" aria-label="Bookings view">
          <button
            type="button"
            aria-pressed={section === 'trips'}
            onClick={() => setSection('trips')}
          >
            Trips
          </button>
          <button
            type="button"
            aria-pressed={section === 'leads'}
            onClick={() => setSection('leads')}
          >
            Leads
          </button>
        </div>
      </div>

      {section === 'trips' ? (
        <div className="af-card">
          <div className="af-card-head">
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
                    aria-pressed={statusFilter === tab}
                    onClick={() => setStatusFilter(tab)}
                  >
                    {tab}
                    <span className="af-cnt af-num">{cnt}</span>
                  </button>
                );
              })}
            </div>

            <label className="af-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search LR, customer, vehicle"
                aria-label="Search trips"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>

          <div className="af-tablewrap">
            {filteredTrips.length === 0 ? (
              <div className="af-empty">
                No trips match. Try another status or search.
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
                        onClick={() => onNavigateOffice(`/office/bookings/${t.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onNavigateOffice(`/office/bookings/${t.id}`);
                          }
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
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {onOpenAddLead && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="af-btn af-btn-dark"
                onClick={onOpenAddLead}
              >
                + Add lead
              </button>
            </div>
          )}

          <div className="af-board">
            {LEAD_STAGES.map(({ key, label }) => {
              const items = leads.filter((l) => l.stage === key);
              return (
                <div key={key} className="af-col">
                  <h3>
                    <span>{label}</span>
                    <span className="af-muted af-num">{items.length}</span>
                  </h3>
                  {items.length === 0 ? (
                    <span className="af-small af-muted" style={{ padding: 6 }}>
                      No leads
                    </span>
                  ) : (
                    items.map((l) => (
                      <div key={l.id} className="af-lead">
                        <b>{l.company}</b>
                        <span className="af-small af-muted">
                          {l.route} · {l.source}
                        </span>
                        {l.estimatedValue > 0 && (
                          <span className="af-small" style={{ fontWeight: 700 }}>
                            Quote {formatINR(l.estimatedValue)}
                          </span>
                        )}
                        <div className="row">
                          {key === 'Quoted' ? (
                            <button
                              type="button"
                              className="af-btn af-btn-dark af-btn-sm"
                              onClick={() => onConvertLeadToBooking?.(l)}
                            >
                              Convert to booking
                            </button>
                          ) : key === 'Converted' ? (
                            <span className="af-pill af-s-delivered">Booked</span>
                          ) : (
                            <button
                              type="button"
                              className="af-btn af-btn-light af-btn-sm"
                              onClick={() =>
                                onMoveLeadStage?.(
                                  l.id,
                                  key === 'New' ? 'Contacted' : 'Quoted'
                                )
                              }
                            >
                              {key === 'New' ? 'Mark contacted' : 'Send quote'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
