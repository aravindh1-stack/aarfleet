import { useEffect, useState } from 'react';
import { BottomSheetModal } from './components/BottomSheetModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { BookingsTripsView } from './components/views/BookingsTripsView';
import { DriversAttendanceView } from './components/views/DriversAttendanceView';
import { DriverPortalView } from './components/views/DriverPortalView';
import { FleetView } from './components/views/FleetView';
import { IntegrationsSettingsView } from './components/views/IntegrationsSettingsView';
import { LandingPageView } from './components/views/LandingPageView';
import { LeadsView } from './components/views/LeadsView';
import { LoginGatewayView } from './components/views/LoginGatewayView';
import { LogsBillingView } from './components/views/LogsBillingView';
import { OfficeDashboardView } from './components/views/OfficeDashboardView';
import { ReportsAnalyticsView } from './components/views/ReportsAnalyticsView';
import { SignupView } from './components/views/SignupView';
import {
  createCompanyWorkspaceAndAdmin,
  generateDriverUsername,
  generateTempPassword,
  loadAuthSession,
  loadFleetState,
  mapDriverStepToOfficeStatus,
  saveAuthSession,
  saveFleetState,
} from './services/fleetService';
import type {
  AttendanceStatus,
  AuthUser,
  BookingTab,
  BottomSheetState,
  CompanyWorkspace,
  Driver,
  DriverPortalRoute,
  DriverTab,
  DriverTripStep,
  FleetAppState,
  IntegrationsSettingsTab,
  LeadItem,
  LeadStage,
  LogsTab,
  OfficeViewId,
  TripStatus,
} from './types/fleet';

interface ParsedRoute {
  area: 'landing' | 'signup' | 'login' | 'office' | 'driver';
  officeView: OfficeViewId;
  bookingTab: BookingTab;
  bookingId?: string;
  driverTab: DriverTab;
  logsTab: LogsTab;
  integrationsTab: IntegrationsSettingsTab;
  driverRoute: DriverPortalRoute;
}

function parsePathname(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/') {
    return {
      area: 'landing',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }

  if (clean === '/signup') {
    return {
      area: 'signup',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }

  if (clean === '/login' || clean === '/driver/login') {
    return {
      area: 'login',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }

  if (clean.startsWith('/driver/')) {
    const validDriverRoutes: DriverPortalRoute[] = [
      '/driver/home',
      '/driver/trips',
      '/driver/odometer',
      '/driver/fuel',
      '/driver/bills',
    ];
    const matched = validDriverRoutes.includes(clean as DriverPortalRoute)
      ? (clean as DriverPortalRoute)
      : '/driver/home';
    return {
      area: 'driver',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: matched,
    };
  }

  // Office routes
  if (clean === '/office/leads') {
    return {
      area: 'office',
      officeView: 'leads',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/bookings/new') {
    return {
      area: 'office',
      officeView: 'bookings-trips',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/bookings/queue') {
    return {
      area: 'office',
      officeView: 'bookings-trips',
      bookingTab: 'next',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean.startsWith('/office/bookings/')) {
    const bookingId = clean.replace('/office/bookings/', '');
    return {
      area: 'office',
      officeView: 'bookings-trips',
      bookingTab: 'details',
      bookingId,
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/fleet') {
    return {
      area: 'office',
      officeView: 'fleet-management',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/drivers') {
    return {
      area: 'office',
      officeView: 'drivers-attendance',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/drivers/new') {
    return {
      area: 'office',
      officeView: 'drivers-attendance',
      bookingTab: 'create',
      driverTab: 'add',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/drivers/attendance') {
    return {
      area: 'office',
      officeView: 'drivers-attendance',
      bookingTab: 'create',
      driverTab: 'attendance',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/logs/duty') {
    return {
      area: 'office',
      officeView: 'logs-billing',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/logs/fuel') {
    return {
      area: 'office',
      officeView: 'logs-billing',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'fuel',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/billing') {
    return {
      area: 'office',
      officeView: 'logs-billing',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'billing',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/reports') {
    return {
      area: 'office',
      officeView: 'reports-analytics',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/integrations') {
    return {
      area: 'office',
      officeView: 'integrations-settings',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
    };
  }
  if (clean === '/office/settings') {
    return {
      area: 'office',
      officeView: 'integrations-settings',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'settings',
      driverRoute: '/driver/home',
    };
  }

  return {
    area: clean.startsWith('/office') ? 'office' : 'landing',
    officeView: 'office-dashboard',
    bookingTab: 'create',
    driverTab: 'directory',
    logsTab: 'duty',
    integrationsTab: 'integrations',
    driverRoute: '/driver/home',
  };
}

const VIEW_TITLES: Record<OfficeViewId, string> = {
  'office-dashboard': 'Office Dashboard',
  leads: 'Leads',
  'bookings-trips': 'Bookings & Trips',
  'fleet-management': 'Fleet & Vehicles',
  'drivers-attendance': 'Drivers & Attendance',
  'logs-billing': 'Logs & Billing',
  'reports-analytics': 'Reports & Analytics',
  'integrations-settings': 'Integrations & Settings',
};

export default function App() {
  const [state, setState] = useState<FleetAppState>(loadFleetState);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadAuthSession);
  const [rememberSession, setRememberSession] = useState<boolean>(true);
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });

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

  const navigateRoute = (nextPath: string, replace = false) => {
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
    }
    setPathname(nextPath);
    setIsMobileSidebarOpen(false);
  };

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Route guard & automatic redirects based on auth state and role
  useEffect(() => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    if (clean === '/') {
      return;
    }

    if (!currentUser) {
      if (clean !== '/login' && clean !== '/signup') {
        navigateRoute('/login', true);
      }
      return;
    }

    if (currentUser.role === 'driver') {
      if (
        clean === '/login' ||
        clean === '/signup' ||
        clean === '/driver/login' ||
        clean.startsWith('/office')
      ) {
        navigateRoute('/driver/home', true);
      }
    } else {
      if (
        clean === '/login' ||
        clean === '/signup' ||
        clean === '/driver/login' ||
        clean.startsWith('/driver')
      ) {
        navigateRoute('/office/dashboard', true);
      }
    }
  }, [currentUser, pathname]);

  // Auto-expand active branch when navigating
  const parsed = parsePathname(pathname);
  useEffect(() => {
    if (parsed.area === 'office') {
      if (
        parsed.officeView === 'bookings-trips' ||
        parsed.officeView === 'drivers-attendance' ||
        parsed.officeView === 'logs-billing' ||
        parsed.officeView === 'integrations-settings'
      ) {
        setExpandedBranches((prev) => ({
          ...prev,
          [parsed.officeView]: true,
        }));
      }
      if (parsed.bookingId && parsed.bookingId !== state.selectedBookingId) {
        setState((prev) => ({ ...prev, selectedBookingId: parsed.bookingId! }));
      }
    }
  }, [parsed.area, parsed.officeView, parsed.bookingId, state.selectedBookingId]);

  useEffect(() => {
    saveFleetState(state);
  }, [state]);

  useEffect(() => {
    saveAuthSession(currentUser, rememberSession);
  }, [currentUser, rememberSession]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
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

  const handleLoginSuccess = (user: AuthUser, remember = true) => {
    setRememberSession(remember);
    setCurrentUser(user);
    if (user.role === 'driver') {
      navigateRoute('/driver/home');
      showToast(`Signed in as ${user.name}`);
    } else {
      navigateRoute('/office/dashboard');
      showToast(`Signed in to ${state.company.name}`);
    }
  };

  const handleSignupSubmit = (payload: {
    companyName: string;
    ownerName: string;
    contact: string;
    password: string;
    gstin: string;
  }) => {
    const { nextState, adminUser } = createCompanyWorkspaceAndAdmin(state, payload);
    setState(nextState);
    setCurrentUser(adminUser);
    navigateRoute('/office/dashboard');
    showToast(`Workspace created for ${nextState.company.name}`);
  };

  const handleLogout = () => {
    const wasDriver = currentUser?.role === 'driver';
    setCurrentUser(null);
    navigateRoute(wasDriver ? '/login' : '/');
    showToast('Signed out');
  };

  const handleToggleBranch = (branchId: OfficeViewId, defaultPath: string) => {
    if (parsed.officeView === branchId) {
      setExpandedBranches((prev) => ({
        ...prev,
        [branchId]: !prev[branchId],
      }));
    } else {
      setExpandedBranches((prev) => ({ ...prev, [branchId]: true }));
      navigateRoute(defaultPath);
    }
  };

  // ==================== OFFICE MUTATIONS ====================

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
    navigateRoute('/office/bookings/new');
    showToast(`Converted ${lead.company} to Booking Engine`);
  };

  const handleAddLead = (payload: Omit<LeadItem, 'id' | 'company_id'>) => {
    const newLead: LeadItem = {
      ...payload,
      company_id: state.company.company_id,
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
    driverId: string;
    driverName: string;
    driverPhone: string;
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
      company_id: state.company.company_id,
      bookingCode: newBookingCode,
      vehicleReg: payload.vehicleReg,
      vehicleType: payload.vehicleType,
      origin: payload.origin,
      destination: payload.destination,
      distanceKm: 340,
      driverId: payload.driverId,
      driverName: payload.driverName,
      driverPhone: payload.driverPhone,
      dispatchPhone: '+91 44 2681 9400',
      eta: '21:15 IST',
      status: 'Dispatched' as TripStatus,
      driverStep: 'Accepted' as DriverTripStep,
      cargoSummary: 'Industrial Commercial Freight · Sealed Dispatch',
      consignee: payload.consignee,
      gstin: payload.gstin,
      baseFreight: payload.baseFreight,
      fastagToll: payload.fastagToll,
      gstType: payload.gstType,
      gstAmount,
      totalPayable,
      advancePaid: Math.round(totalPayable * 0.3),
      driverBatta: 1100,
      battaStatus: 'Pending' as const,
      telemetryNote: `Dispatched from ${payload.origin} Hub · FASTag active`,
      nextPickup: `${payload.destination} Depot • 09:00 AM`,
    };

    const nextInvNum = 414 + state.invoices.length;
    const halfGst = Math.round(gstAmount / 2);
    const newInvoice = {
      id: `inv-${Date.now()}`,
      company_id: state.company.company_id,
      invoiceNumber: `${state.company.invoice_prefix}${nextInvNum}`,
      customer: payload.consignee,
      gstin: payload.gstin,
      freightPlusToll: subtotal,
      gstType: payload.gstType,
      cgst: payload.gstType === 'intra' ? halfGst : 0,
      sgst: payload.gstType === 'intra' ? gstAmount - halfGst : 0,
      igst: payload.gstType === 'inter' ? gstAmount : 0,
      total: totalPayable,
      status: 'Pending' as const,
      issuedDate: '18 Dec 2026',
    };

    setState((prev) => ({
      ...prev,
      trips: [newTrip, ...prev.trips],
      invoices: [newInvoice, ...prev.invoices],
      selectedBookingId: newTripId,
    }));
    setBookingPrefill(null);
    navigateRoute('/office/bookings/queue');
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
              advancePaid: Math.min(
                t.totalPayable,
                t.advancePaid + additionalAdvance
              ),
            }
          : t
      ),
    }));
    showToast('Advance payment recorded');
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
          company_id: state.company.company_id,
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

  const handleAddDriver = (payload: {
    name: string;
    mobile: string;
    email: string;
    licenseNumber: string;
    licenseExpiry: string;
    bankDetails: string;
    salaryPackage: string;
    assignedVehicle: string;
    corridorOrHub: string;
  }) => {
    const username = generateDriverUsername(
      payload.assignedVehicle,
      state.drivers
    );
    const tempPassword = generateTempPassword(8);
    const driverId = `drv-${Date.now()}`;

    const newDriver: Driver = {
      ...payload,
      id: driverId,
      company_id: state.company.company_id,
      role: 'driver',
      complianceStatus: 'HMV Valid',
      username,
      tempPassword,
      accountStatus: 'Active',
    };

    setState((prev) => ({
      ...prev,
      drivers: [newDriver, ...prev.drivers],
      attendance: [
        {
          id: `att-${Date.now()}`,
          company_id: prev.company.company_id,
          driverId,
          driverName: newDriver.name,
          checkIn: '—',
          checkOut: '—',
          shift: 'Morning Shift',
          status: 'Present',
        },
        ...prev.attendance,
      ],
    }));

    setBottomSheet({
      type: 'driver-credentials',
      credentials: {
        driverId,
        driverName: newDriver.name,
        mobile: newDriver.mobile,
        assignedVehicle: newDriver.assignedVehicle,
        username,
        tempPassword,
        companyName: state.company.name,
      },
    });
  };

  const handleResetDriverPassword = (driverId: string) => {
    const target = state.drivers.find((d) => d.id === driverId);
    if (!target) return;
    const nextPassword = generateTempPassword(8);
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.id === driverId ? { ...d, tempPassword: nextPassword } : d
      ),
    }));
    setBottomSheet({
      type: 'driver-credentials',
      credentials: {
        driverId: target.id,
        driverName: target.name,
        mobile: target.mobile,
        assignedVehicle: target.assignedVehicle,
        username: target.username,
        tempPassword: nextPassword,
        companyName: state.company.name,
        isReset: true,
      },
    });
  };

  const handleToggleDriverAccountStatus = (driverId: string) => {
    const target = state.drivers.find((d) => d.id === driverId);
    if (!target) return;
    const nextStatus = target.accountStatus === 'Active' ? 'Blocked' : 'Active';
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.id === driverId ? { ...d, accountStatus: nextStatus } : d
      ),
    }));
    showToast(
      nextStatus === 'Blocked'
        ? `Suspended login for ${target.name} (${target.username})`
        : `Activated login for ${target.name}`
    );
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
          company_id: prev.company.company_id,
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
                  loggedAt: 'Just now',
                  status: payload.markCompleted
                    ? ('Completed' as const)
                    : d.status,
                }
              : d
          )
        : [
            {
              id: `duty-${Date.now()}`,
              company_id: prev.company.company_id,
              vehicleReg: payload.vehicleReg,
              startKm: Math.max(0, payload.endKm - 120),
              endKm: payload.endKm,
              loggedAt: 'Just now',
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

  const handleSaveCompanySettings = (updated: CompanyWorkspace) => {
    setState((prev) => ({
      ...prev,
      company: updated,
    }));
    showToast('Company workspace settings saved');
  };

  const handleExportAccountingCsv = () => {
    const header =
      'Invoice Number,Customer,GSTIN,Taxable Value,CGST,SGST,IGST,Total,Status,Issued Date\n';
    const rows = state.invoices
      .map(
        (inv) =>
          `${inv.invoiceNumber},"${inv.customer}",${inv.gstin},${inv.freightPlusToll},${inv.cgst},${inv.sgst},${inv.igst},${inv.total},${inv.status},"${inv.issuedDate}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aarfleet-tally-zoho-gst-ledger.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported Tally / Zoho GSTR-1 CSV ledger');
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

  // ==================== DRIVER PORTAL MUTATIONS ====================

  const handleDriverPunchAttendance = (driverId: string, action: 'in' | 'out') => {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const driverObj = state.drivers.find((d) => d.id === driverId);

    setState((prev) => {
      const exists = prev.attendance.some((a) => a.driverId === driverId);
      const updated = exists
        ? prev.attendance.map((a) =>
            a.driverId === driverId
              ? action === 'in'
                ? {
                    ...a,
                    checkIn: nowTime,
                    checkOut: '—',
                    status: 'Present' as const,
                  }
                : {
                    ...a,
                    checkOut: nowTime,
                    status: 'Present' as const,
                  }
              : a
          )
        : [
            {
              id: `att-${Date.now()}`,
              company_id: prev.company.company_id,
              driverId,
              driverName: driverObj?.name || 'Driver',
              checkIn: action === 'in' ? nowTime : '—',
              checkOut: action === 'out' ? nowTime : '—',
              shift: 'Morning Shift',
              status: 'Present' as const,
            },
            ...prev.attendance,
          ];
      return { ...prev, attendance: updated };
    });

    showToast(
      action === 'in'
        ? `Checked in at ${nowTime} (Synced to Office)`
        : `Checked out at ${nowTime} (Synced to Office)`
    );
  };

  const handleDriverAdvanceTripStep = (tripId: string, nextStep: DriverTripStep) => {
    const mappedOfficeStatus = mapDriverStepToOfficeStatus(nextStep);
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              driverStep: nextStep,
              status: mappedOfficeStatus,
              telemetryNote: `Driver updated step to ${nextStep}`,
            }
          : t
      ),
    }));
    showToast(`Trip updated to ${nextStep}`);
  };

  const handleDriverSubmitOdometer = (payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    photoDataUrl?: string;
  }) => {
    const validEnd = Math.max(payload.startKm, payload.endKm);
    setState((prev) => ({
      ...prev,
      dutyLogs: [
        {
          id: `duty-${Date.now()}`,
          company_id: prev.company.company_id,
          driverId: payload.driverId,
          vehicleReg: payload.vehicleReg,
          startKm: payload.startKm,
          endKm: validEnd,
          photoDataUrl: payload.photoDataUrl,
          loggedAt: 'Driver Portal · Just now',
          status: 'On Duty',
        },
        ...prev.dutyLogs,
      ],
    }));
    showToast(`Odometer synced (${(validEnd - payload.startKm).toLocaleString('en-IN')} km)`);
  };

  const handleDriverSubmitFuel = (payload: {
    driverId: string;
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    stationName: string;
    receiptPhotoUrl?: string;
  }) => {
    const latestVehicleDuty = state.dutyLogs.find(
      (d) => d.vehicleReg === payload.vehicleReg
    );
    const estDistance = latestVehicleDuty
      ? Math.max(120, Math.abs(payload.odometerKm - latestVehicleDuty.startKm))
      : 380;
    const efficiency = Number((estDistance / Math.max(1, payload.liters)).toFixed(2));

    setState((prev) => ({
      ...prev,
      fuelLogs: [
        {
          id: `fuel-${Date.now()}`,
          company_id: prev.company.company_id,
          driverId: payload.driverId,
          vehicleReg: payload.vehicleReg,
          liters: payload.liters,
          fuelCost: payload.fuelCost,
          odometerKm: payload.odometerKm,
          stationName: payload.stationName,
          receiptPhotoUrl: payload.receiptPhotoUrl,
          distanceCovered: estDistance,
          efficiencyKmPerL: efficiency,
          loggedAt: `Just now · ${payload.stationName}`,
        },
        ...prev.fuelLogs,
      ],
    }));
    showToast(`Fuel entry saved (${payload.liters}L)`);
  };

  // ==================== RENDER BY ROUTE AREA ====================

  if (parsed.area === 'landing') {
    return (
      <>
        <LandingPageView
          currentUser={currentUser}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onNavigateRoute={navigateRoute}
          onLogout={handleLogout}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-gutter-lg py-gutter-sm rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-md shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  if (parsed.area === 'signup') {
    return (
      <>
        <SignupView
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onNavigateRoute={navigateRoute}
          onSignupSubmit={handleSignupSubmit}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-gutter-lg py-gutter-sm rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-md shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  if (parsed.area === 'login') {
    return (
      <>
        <LoginGatewayView
          state={state}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onNavigateRoute={navigateRoute}
          onLoginSuccess={handleLoginSuccess}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-gutter-lg py-gutter-sm rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-md shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  if (!currentUser) {
    return null;
  }

  if (parsed.area === 'driver' && currentUser.role === 'driver') {
    const loggedDriver =
      state.drivers.find(
        (d) => d.id === currentUser.driver_id || d.id === currentUser.id
      ) || state.drivers[0];

    const driverAttendance = state.attendance.find(
      (a) => a.driverId === loggedDriver.id || a.driverName === loggedDriver.name
    );

    const scopedTrips = state.trips.filter(
      (t) => t.driverId === loggedDriver.id || t.driverName === loggedDriver.name
    );
    const scopedDutyLogs = state.dutyLogs.filter(
      (d) =>
        d.driverId === loggedDriver.id ||
        d.vehicleReg === loggedDriver.assignedVehicle
    );
    const scopedFuelLogs = state.fuelLogs.filter(
      (f) =>
        f.driverId === loggedDriver.id ||
        f.vehicleReg === loggedDriver.assignedVehicle
    );

    return (
      <>
        <DriverPortalView
          route={parsed.driverRoute}
          company={state.company}
          currentUser={currentUser}
          driver={loggedDriver}
          driverAttendance={driverAttendance}
          driverTrips={scopedTrips}
          driverDutyLogs={scopedDutyLogs}
          driverFuelLogs={scopedFuelLogs}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onNavigateDriver={(r) => navigateRoute(r)}
          onLogout={handleLogout}
          onPunchAttendance={handleDriverPunchAttendance}
          onAdvanceTripStep={handleDriverAdvanceTripStep}
          onSubmitDriverOdometer={handleDriverSubmitOdometer}
          onSubmitDriverFuel={handleDriverSubmitFuel}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-4 z-50 px-gutter-lg py-gutter-sm rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-md shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Office Portal (/office/*)
  const topbarTitle =
    parsed.officeView === 'integrations-settings' &&
    parsed.integrationsTab === 'settings'
      ? 'Company Settings'
      : VIEW_TITLES[parsed.officeView];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar
        currentView={parsed.officeView}
        bookingTab={parsed.bookingTab}
        driverTab={parsed.driverTab}
        logsTab={parsed.logsTab}
        integrationsTab={parsed.integrationsTab}
        selectedBookingId={state.selectedBookingId}
        company={state.company}
        currentUser={currentUser}
        isDesktopCollapsed={isDesktopCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        expandedBranches={expandedBranches}
        onToggleDesktopCollapse={() => setIsDesktopCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNavigateOffice={(path) => navigateRoute(path)}
        onToggleBranch={handleToggleBranch}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          title={topbarTitle}
          company={state.company}
          currentUser={currentUser}
          isDark={isDark}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onToggleTheme={handleToggleTheme}
          onNewBooking={() => navigateRoute('/office/bookings/new')}
          onNavigateRoute={navigateRoute}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-gutter-lg pb-24 lg:p-page-margin max-w-[1440px] w-full mx-auto">
          <div className="flex flex-col gap-gutter-xl">
            {parsed.officeView === 'office-dashboard' && (
              <OfficeDashboardView
                vehicles={state.vehicles}
                trips={state.trips}
                leads={state.leads}
                invoices={state.invoices}
                expiryAlerts={state.expiryAlerts}
                onNavigateOffice={(path) => navigateRoute(path)}
                onOpenExpiryAction={(alertId) =>
                  setBottomSheet({ type: 'expiry-action', alertId })
                }
              />
            )}

            {parsed.officeView === 'leads' && (
              <LeadsView
                leads={state.leads}
                onMoveLeadStage={handleMoveLeadStage}
                onOpenAddLead={() => setBottomSheet({ type: 'add-lead' })}
                onConvertLeadToBooking={handleConvertLeadToBooking}
              />
            )}

            {parsed.officeView === 'bookings-trips' && (
              <BookingsTripsView
                activeTab={parsed.bookingTab}
                trips={state.trips}
                selectedBookingId={parsed.bookingId || state.selectedBookingId}
                vehicles={state.vehicles}
                drivers={state.drivers}
                prefillDraft={bookingPrefill}
                onNavigateOffice={(path) => navigateRoute(path)}
                onCreateBooking={handleCreateBooking}
                onUpdateTripStatus={handleUpdateTripStatus}
                onRecordAdvance={handleRecordAdvance}
              />
            )}

            {parsed.officeView === 'fleet-management' && (
              <FleetView
                vehicles={state.vehicles}
                onOpenAddVehicle={() => setBottomSheet({ type: 'add-vehicle' })}
                onSelectVehicle={(vehicleId) =>
                  setBottomSheet({ type: 'vehicle-detail', vehicleId })
                }
              />
            )}

            {parsed.officeView === 'drivers-attendance' && (
              <DriversAttendanceView
                activeTab={parsed.driverTab}
                drivers={state.drivers}
                attendance={state.attendance}
                vehicles={state.vehicles}
                onNavigateOffice={(path) => navigateRoute(path)}
                onAddDriver={handleAddDriver}
                onResetDriverPassword={handleResetDriverPassword}
                onToggleDriverAccountStatus={handleToggleDriverAccountStatus}
                onUpdateAttendanceStatus={handleUpdateAttendanceStatus}
              />
            )}

            {parsed.officeView === 'logs-billing' && (
              <LogsBillingView
                activeTab={parsed.logsTab}
                dutyLogs={state.dutyLogs}
                fuelLogs={state.fuelLogs}
                invoices={state.invoices}
                minMileageThreshold={state.company.min_mileage_km_l}
                onNavigateOffice={(path) => navigateRoute(path)}
                onOpenFuelEntry={() => setBottomSheet({ type: 'fuel-entry' })}
                onOpenOdometerModal={(vehicleReg) =>
                  setBottomSheet({ type: 'odometer-update', vehicleReg })
                }
                onOpenInvoicePreview={(invoiceId) =>
                  setBottomSheet({ type: 'invoice-preview', invoiceId })
                }
              />
            )}

            {parsed.officeView === 'reports-analytics' && (
              <ReportsAnalyticsView
                invoices={state.invoices}
                fuelLogs={state.fuelLogs}
              />
            )}

            {parsed.officeView === 'integrations-settings' && (
              <IntegrationsSettingsView
                activeTab={parsed.integrationsTab}
                integrations={state.integrations}
                company={state.company}
                invoices={state.invoices}
                onNavigateOffice={(path) => navigateRoute(path)}
                onToggleIntegration={handleToggleIntegration}
                onConfigureIntegration={(integrationId) =>
                  setBottomSheet({
                    type: 'integration-config',
                    integrationId,
                  })
                }
                onSaveCompanySettings={handleSaveCompanySettings}
                onExportAccountingCsv={handleExportAccountingCsv}
              />
            )}
          </div>
        </main>
      </div>

      <MobileBottomNav
        currentView={parsed.officeView}
        onNavigateOffice={(path) => navigateRoute(path)}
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
        onNavigateOffice={(path) => navigateRoute(path)}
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
