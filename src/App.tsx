import { useEffect, useState } from 'react';
import { BottomSheetModal } from './components/BottomSheetModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { BookingsTripsView } from './components/views/BookingsTripsView';
import { DriversAttendanceView } from './components/views/DriversAttendanceView';
import { DriverWorkspaceView } from './components/views/DriverWorkspaceView';
import { FleetView } from './components/views/FleetView';
import { IntegrationsView } from './components/views/IntegrationsView';
import { LeadsView } from './components/views/LeadsView';
import { LogsBillingView } from './components/views/LogsBillingView';
import { OfficeDashboardView } from './components/views/OfficeDashboardView';
import { ReportsAnalyticsView } from './components/views/ReportsAnalyticsView';
import { INITIAL_FLEET_STATE } from './data/initialData';
import type {
  AppMode,
  AttendanceStatus,
  BookingTab,
  BottomSheetState,
  Driver,
  DriverTab,
  FleetAppState,
  LeadItem,
  LeadStage,
  LogsTab,
  TripStatus,
  ViewId,
} from './types/fleet';

const STORAGE_KEY = 'aarfleet-command-state-v1';

const VIEW_TITLES: Record<ViewId, string> = {
  'office-dashboard': 'Office Dashboard',
  leads: 'Leads',
  'bookings-trips': 'Bookings & Trips',
  'fleet-management': 'Fleet & Vehicles',
  'drivers-attendance': 'Drivers & Attendance',
  'logs-billing': 'Logs & Billing',
  'reports-analytics': 'Reports & Analytics',
  integrations: 'Integrations',
};

function loadInitialState(): FleetAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as FleetAppState;
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_FLEET_STATE;
}

export default function App() {
  const [state, setState] = useState<FleetAppState>(loadInitialState);
  const [appMode, setAppMode] = useState<AppMode>('office');
  const [currentView, setCurrentView] = useState<ViewId>('office-dashboard');
  const [bookingTab, setBookingTab] = useState<BookingTab>('create');
  const [driverTab, setDriverTab] = useState<DriverTab>('directory');
  const [logsTab, setLogsTab] = useState<LogsTab>('duty');
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [bottomSheet, setBottomSheet] = useState<BottomSheetState>({ type: 'closed' });
  const [bookingPrefill, setBookingPrefill] = useState<{
    consignee: string;
    baseFreight: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleToggleTheme = () => {
    const html = document.documentElement;
    const nextDark = !html.classList.contains('dark');
    html.classList.toggle('dark', nextDark);
    html.classList.toggle('light', !nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem('aarfleet-theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  };

  const handleSwitchView = (view: ViewId, subTab?: string) => {
    setAppMode('office');
    setCurrentView(view);
    if (view === 'bookings-trips') {
      setBookingTab((subTab as BookingTab) || 'create');
      setExpandedBranches((prev) => ({ ...prev, 'bookings-trips': true }));
    } else if (view === 'drivers-attendance') {
      setDriverTab((subTab as DriverTab) || 'directory');
      setExpandedBranches((prev) => ({ ...prev, 'drivers-attendance': true }));
    } else if (view === 'logs-billing') {
      setLogsTab((subTab as LogsTab) || 'duty');
      setExpandedBranches((prev) => ({ ...prev, 'logs-billing': true }));
    }
    setIsMobileSidebarOpen(false);
  };

  const handleToggleBranch = (branchId: ViewId, defaultSubTab: string) => {
    if (currentView === branchId && appMode === 'office') {
      setExpandedBranches((prev) => ({
        ...prev,
        [branchId]: !prev[branchId],
      }));
    } else {
      setExpandedBranches((prev) => ({ ...prev, [branchId]: true }));
      handleSwitchView(branchId, defaultSubTab);
    }
  };

  const activeDriver =
    state.drivers.find((d) => d.id === state.activeDriverId) || state.drivers[0];

  const topbarTitle =
    appMode === 'driver'
      ? `Driver View — ${activeDriver?.name || 'Murugan K.'}`
      : VIEW_TITLES[currentView];

  // State mutations
  const handleMoveLeadStage = (leadId: string, nextStage: LeadStage) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId ? { ...l, stage: nextStage } : l
      ),
    }));
    showToast(`Lead moved to ${nextStage}`);
  };

  const handleConvertLeadToBooking = (lead: LeadItem) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === lead.id ? { ...l, stage: 'Converted' } : l
      ),
    }));
    setBookingPrefill({
      consignee: lead.company,
      baseFreight: lead.estimatedValue,
    });
    handleSwitchView('bookings-trips', 'create');
    showToast(`Converted ${lead.company} to Booking Engine`);
  };

  const handleAddLead = (payload: Omit<LeadItem, 'id'>) => {
    const newLead: LeadItem = {
      ...payload,
      id: `lead-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
    }));
    showToast(`Lead added: ${payload.company}`);
  };

  const handleCreateBooking = (payload: {
    origin: string;
    destination: string;
    vehicleReg: string;
    vehicleType: string;
    driverName: string;
    consignee: string;
    gstin: string;
    baseFreight: number;
    fastagToll: number;
    gstType: 'intra' | 'inter';
  }) => {
    const subtotal = payload.baseFreight + payload.fastagToll;
    const gstAmount = Math.round(subtotal * 0.12);
    const totalPayable = subtotal + gstAmount;
    const nextCodeNum = 941 + state.trips.length;
    const newTripId = `trip-${Date.now()}`;
    const newBookingCode = `BK-2026-0${nextCodeNum}`;

    const newTrip = {
      id: newTripId,
      bookingCode: newBookingCode,
      vehicleReg: payload.vehicleReg,
      vehicleType: payload.vehicleType,
      origin: payload.origin,
      destination: payload.destination,
      distanceKm: 340,
      driverName: payload.driverName,
      eta: '21:15 IST',
      status: 'Dispatched' as TripStatus,
      consignee: payload.consignee,
      gstin: payload.gstin,
      baseFreight: payload.baseFreight,
      fastagToll: payload.fastagToll,
      gstType: payload.gstType,
      gstAmount,
      totalPayable,
      advancePaid: Math.round(totalPayable * 0.3),
      driverBatta: 1100,
      telemetryNote: `Dispatched from ${payload.origin} Hub · FASTag active`,
      nextPickup: `${payload.destination} Depot • 09:00 AM`,
    };

    const nextInvNum = 414 + state.invoices.length;
    const halfGst = Math.round(gstAmount / 2);
    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-TN-${nextInvNum}`,
      customer: payload.consignee,
      gstin: payload.gstin,
      freightPlusToll: subtotal,
      gstType: payload.gstType,
      cgst: payload.gstType === 'intra' ? halfGst : 0,
      sgst: payload.gstType === 'intra' ? gstAmount - halfGst : 0,
      igst: payload.gstType === 'inter' ? gstAmount : 0,
      total: totalPayable,
      status: 'Pending' as const,
      issuedDate: '17 Dec 2026',
    };

    setState((prev) => ({
      ...prev,
      trips: [newTrip, ...prev.trips],
      invoices: [newInvoice, ...prev.invoices],
      selectedBookingId: newTripId,
    }));
    setBookingPrefill(null);
    setBookingTab('next');
    showToast(`Dispatched ${newBookingCode} & generated ${newInvoice.invoiceNumber}`);
  };

  const handleUpdateTripStatus = (tripId: string, status: TripStatus) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? { ...t, status } : t)),
    }));
    showToast(`Trip status updated to ${status}`);
  };

  const handleRecordAdvance = (tripId: string, additionalAdvance: number) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              advancePaid: Math.min(t.totalPayable, t.advancePaid + additionalAdvance),
            }
          : t
      ),
    }));
    showToast(`Advance payment recorded`);
  };

  const handleAddVehicle = (payload: {
    regNumber: string;
    type: string;
    assignedDriver: string;
    fcExpiry: string;
    permitExpiry: string;
    insuranceExpiry: string;
  }) => {
    setState((prev) => ({
      ...prev,
      vehicles: [
        {
          id: `veh-${Date.now()}`,
          regNumber: payload.regNumber,
          type: payload.type,
          assignedDriver: payload.assignedDriver,
          complianceNote: `All docs valid till ${payload.fcExpiry}`,
          fcExpiry: payload.fcExpiry,
          permitExpiry: payload.permitExpiry,
          insuranceExpiry: payload.insuranceExpiry,
          status: 'Active',
        },
        ...prev.vehicles,
      ],
    }));
    showToast(`Registered ${payload.regNumber}`);
  };

  const handleRenewVehicleDoc = (vehicleId: string) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              status: 'Active',
              complianceNote: 'Renewed • All docs valid till Dec 2027',
              fcExpiry: '2027-12-17',
              permitExpiry: '2027-12-17',
            }
          : v
      ),
    }));
    showToast('Vehicle compliance marked renewed');
  };

  const handleAddDriver = (payload: Omit<Driver, 'id' | 'complianceStatus'>) => {
    const newDriver: Driver = {
      ...payload,
      id: `drv-${Date.now()}`,
      complianceStatus: 'HMV Valid',
    };
    setState((prev) => ({
      ...prev,
      drivers: [newDriver, ...prev.drivers],
      attendance: [
        {
          id: `att-${Date.now()}`,
          driverName: newDriver.name,
          checkIn: '06:15 AM',
          checkOut: '—',
          shift: 'Morning Shift',
          status: 'Present',
        },
        ...prev.attendance,
      ],
    }));
    showToast(`Onboarded driver ${payload.name}`);
  };

  const handleUpdateAttendanceStatus = (
    recordId: string,
    status: AttendanceStatus
  ) => {
    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              status,
              checkIn:
                status === 'Present' || status === 'On Trip'
                  ? rec.checkIn === '—'
                    ? '06:05 AM'
                    : rec.checkIn
                  : '—',
            }
          : rec
      ),
    }));
  };

  const handleAddFuelLog = (payload: {
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    distanceCovered: number;
  }) => {
    const efficiency = Number(
      (payload.distanceCovered / Math.max(1, payload.liters)).toFixed(2)
    );
    setState((prev) => ({
      ...prev,
      fuelLogs: [
        {
          id: `fuel-${Date.now()}`,
          vehicleReg: payload.vehicleReg,
          liters: payload.liters,
          fuelCost: payload.fuelCost,
          distanceCovered: payload.distanceCovered,
          efficiencyKmPerL: efficiency,
          loggedAt: 'Just now · Highway Fuel Bunk',
        },
        ...prev.fuelLogs,
      ],
    }));
    showToast(`Logged ${payload.liters}L diesel (${efficiency.toFixed(2)} km/L)`);
  };

  const handleUpdateOdometer = (payload: {
    vehicleReg: string;
    endKm: number;
    markCompleted: boolean;
  }) => {
    setState((prev) => {
      const exists = prev.dutyLogs.some(
        (d) => d.vehicleReg === payload.vehicleReg
      );
      const updatedDuty = exists
        ? prev.dutyLogs.map((d) =>
            d.vehicleReg === payload.vehicleReg
              ? {
                  ...d,
                  endKm: Math.max(d.startKm, payload.endKm),
                  status: payload.markCompleted
                    ? ('Completed' as const)
                    : d.status,
                }
              : d
          )
        : [
            {
              id: `duty-${Date.now()}`,
              vehicleReg: payload.vehicleReg,
              startKm: Math.max(0, payload.endKm - 120),
              endKm: payload.endKm,
              status: payload.markCompleted
                ? ('Completed' as const)
                : ('On Duty' as const),
            },
            ...prev.dutyLogs,
          ];
      return { ...prev, dutyLogs: updatedDuty };
    });
    showToast(`Odometer updated for ${payload.vehicleReg}`);
  };

  const handleMarkInvoicePaid = (invoiceId: string) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'Paid' } : inv
      ),
    }));
    showToast('Invoice marked as Paid');
  };

  const handleToggleIntegration = (id: string) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((item) =>
        item.id === id
          ? {
              ...item,
              enabled: !item.enabled,
              lastSynced: !item.enabled ? 'Just now' : 'Paused',
            }
          : item
      ),
    }));
  };

  const handleResolveExpiryAlert = (alertId: string) => {
    setState((prev) => {
      const target = prev.expiryAlerts.find((a) => a.id === alertId);
      return {
        ...prev,
        expiryAlerts: prev.expiryAlerts.filter((a) => a.id !== alertId),
        vehicles: target
          ? prev.vehicles.map((v) =>
              v.regNumber === target.subject
                ? {
                    ...v,
                    status: 'Active',
                    complianceNote: 'Renewed • All docs valid till Dec 2027',
                  }
                : v
            )
          : prev.vehicles,
      };
    });
    showToast('Compliance alert cleared');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar
        currentView={currentView}
        bookingTab={bookingTab}
        driverTab={driverTab}
        logsTab={logsTab}
        isDesktopCollapsed={isDesktopCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        expandedBranches={expandedBranches}
        onToggleDesktopCollapse={() => setIsDesktopCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSwitchView={handleSwitchView}
        onToggleBranch={handleToggleBranch}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          title={topbarTitle}
          appMode={appMode}
          isDark={isDark}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onSetAppMode={setAppMode}
          onToggleTheme={handleToggleTheme}
          onNewBooking={() => handleSwitchView('bookings-trips', 'create')}
        />

        <main className="flex-1 p-gutter-lg pb-24 lg:p-page-margin max-w-[1440px] w-full mx-auto">
          {appMode === 'office' ? (
            <div className="flex flex-col gap-gutter-xl">
              {currentView === 'office-dashboard' && (
                <OfficeDashboardView
                  vehicles={state.vehicles}
                  trips={state.trips}
                  leads={state.leads}
                  invoices={state.invoices}
                  expiryAlerts={state.expiryAlerts}
                  onSwitchView={handleSwitchView}
                  onOpenTripDetail={(tripId) =>
                    setBottomSheet({ type: 'trip-detail', tripId })
                  }
                  onOpenFuelEntry={() => setBottomSheet({ type: 'fuel-entry' })}
                  onOpenExpiryAction={(alertId) =>
                    setBottomSheet({ type: 'expiry-action', alertId })
                  }
                />
              )}

              {currentView === 'leads' && (
                <LeadsView
                  leads={state.leads}
                  onMoveLeadStage={handleMoveLeadStage}
                  onOpenAddLead={() => setBottomSheet({ type: 'add-lead' })}
                  onConvertLeadToBooking={handleConvertLeadToBooking}
                />
              )}

              {currentView === 'bookings-trips' && (
                <BookingsTripsView
                  activeTab={bookingTab}
                  trips={state.trips}
                  selectedBookingId={state.selectedBookingId}
                  vehicles={state.vehicles}
                  drivers={state.drivers}
                  prefillDraft={bookingPrefill}
                  onSetTab={setBookingTab}
                  onSelectBooking={(id) =>
                    setState((prev) => ({ ...prev, selectedBookingId: id }))
                  }
                  onCreateBooking={handleCreateBooking}
                  onUpdateTripStatus={handleUpdateTripStatus}
                  onRecordAdvance={handleRecordAdvance}
                  onOpenGstLedger={() =>
                    handleSwitchView('logs-billing', 'billing')
                  }
                />
              )}

              {currentView === 'fleet-management' && (
                <FleetView
                  vehicles={state.vehicles}
                  onOpenAddVehicle={() =>
                    setBottomSheet({ type: 'add-vehicle' })
                  }
                  onSelectVehicle={(vehicleId) =>
                    setBottomSheet({ type: 'vehicle-detail', vehicleId })
                  }
                />
              )}

              {currentView === 'drivers-attendance' && (
                <DriversAttendanceView
                  activeTab={driverTab}
                  drivers={state.drivers}
                  attendance={state.attendance}
                  vehicles={state.vehicles}
                  onSetTab={setDriverTab}
                  onAddDriver={handleAddDriver}
                  onUpdateAttendanceStatus={handleUpdateAttendanceStatus}
                />
              )}

              {currentView === 'logs-billing' && (
                <LogsBillingView
                  activeTab={logsTab}
                  dutyLogs={state.dutyLogs}
                  fuelLogs={state.fuelLogs}
                  invoices={state.invoices}
                  onSetTab={setLogsTab}
                  onOpenFuelEntry={() => setBottomSheet({ type: 'fuel-entry' })}
                  onOpenOdometerModal={(vehicleReg) =>
                    setBottomSheet({ type: 'odometer-update', vehicleReg })
                  }
                  onOpenInvoicePreview={(invoiceId) =>
                    setBottomSheet({ type: 'invoice-preview', invoiceId })
                  }
                />
              )}

              {currentView === 'reports-analytics' && (
                <ReportsAnalyticsView
                  invoices={state.invoices}
                  fuelLogs={state.fuelLogs}
                />
              )}

              {currentView === 'integrations' && (
                <IntegrationsView
                  integrations={state.integrations}
                  onToggleIntegration={handleToggleIntegration}
                  onConfigureIntegration={(integrationId) =>
                    setBottomSheet({
                      type: 'integration-config',
                      integrationId,
                    })
                  }
                />
              )}
            </div>
          ) : (
            <DriverWorkspaceView
              drivers={state.drivers}
              activeDriverId={state.activeDriverId}
              trips={state.trips}
              onSelectDriver={(driverId) =>
                setState((prev) => ({ ...prev, activeDriverId: driverId }))
              }
              onOpenOdometerModal={(tripId, vehicleReg) =>
                setBottomSheet({ type: 'odometer-update', tripId, vehicleReg })
              }
              onOpenFuelModal={(vehicleReg) =>
                setBottomSheet({ type: 'fuel-entry', defaultVehicle: vehicleReg })
              }
              onUpdateTripStatus={handleUpdateTripStatus}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        currentView={currentView}
        onSwitchView={handleSwitchView}
        onOpenSidebar={() => setIsMobileSidebarOpen(true)}
      />

      <BottomSheetModal
        sheet={bottomSheet}
        state={state}
        onClose={() => setBottomSheet({ type: 'closed' })}
        onUpdateTripStatus={handleUpdateTripStatus}
        onMarkInvoicePaid={handleMarkInvoicePaid}
        onAddFuelLog={handleAddFuelLog}
        onUpdateOdometer={handleUpdateOdometer}
        onAddLead={handleAddLead}
        onAddVehicle={handleAddVehicle}
        onRenewVehicleDoc={handleRenewVehicleDoc}
        onResolveExpiryAlert={handleResolveExpiryAlert}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-gutter-lg py-gutter-sm rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-md shadow-lg border border-light-outline/20"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
