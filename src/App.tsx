import { Suspense, lazy, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SkeletonCard } from './components/ui';
import { queryKeys } from './lib/queryClient';
import { AarFleetShell } from './components/AarFleetShell';
import { BottomSheetModal } from './components/BottomSheetModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { NewBookingDrawer, type NewBookingPrefill } from './components/NewBookingDrawer';
import { RecordPaymentModal } from './components/RecordPaymentModal';
import { LandingPageView } from './components/views/LandingPageView';
import { LegalPageView } from './components/views/LegalPageView';
import { LoginGatewayView } from './components/views/LoginGatewayView';
import { PendingApprovalView } from './components/views/PendingApprovalView';
import { SignupView } from './components/views/SignupView';

// Lazy-loaded portal routes (/office, /driver, /super-admin, /design)
const BookingsTripsView = lazy(() =>
  import('./components/views/BookingsTripsView').then((m) => ({
    default: m.BookingsTripsView,
  }))
);
const DesignSystemView = lazy(() =>
  import('./components/views/DesignSystemView').then((m) => ({
    default: m.DesignSystemView,
  }))
);
const DriversAttendanceView = lazy(() =>
  import('./components/views/DriversAttendanceView').then((m) => ({
    default: m.DriversAttendanceView,
  }))
);
const DriverPortalView = lazy(() =>
  import('./components/views/DriverPortalView').then((m) => ({
    default: m.DriverPortalView,
  }))
);
const FleetView = lazy(() =>
  import('./components/views/FleetView').then((m) => ({
    default: m.FleetView,
  }))
);
const HubsView = lazy(() =>
  import('./components/views/HubsView').then((m) => ({
    default: m.HubsView,
  }))
);
const IntegrationsSettingsView = lazy(() =>
  import('./components/views/IntegrationsSettingsView').then((m) => ({
    default: m.IntegrationsSettingsView,
  }))
);
const LeadsView = lazy(() =>
  import('./components/views/LeadsView').then((m) => ({
    default: m.LeadsView,
  }))
);
const LogsBillingView = lazy(() =>
  import('./components/views/LogsBillingView').then((m) => ({
    default: m.LogsBillingView,
  }))
);
const OfficeDashboardView = lazy(() =>
  import('./components/views/OfficeDashboardView').then((m) => ({
    default: m.OfficeDashboardView,
  }))
);
const ReportsAnalyticsView = lazy(() =>
  import('./components/views/ReportsAnalyticsView').then((m) => ({
    default: m.ReportsAnalyticsView,
  }))
);
const SuperAdminView = lazy(() =>
  import('./components/views/SuperAdminView').then((m) => ({
    default: m.SuperAdminView,
  }))
);

const RouteLoadingFallback = () => (
  <div className="p-4 sm:p-6 space-y-4">
    <SkeletonCard />
    <SkeletonCard />
  </div>
);
import {
  mapDriverStepToOfficeStatus,
} from './services/fleetService';
import { supabase } from './lib/supabase';
import { printInvoiceReceiptPdf } from './utils/printInvoicePdf';
import {
  EMPTY_FLEET_STATE,
  createBookingWithInvoiceDb,
  createDriverViaAdminApi,
  createHubDb,
  createLeadDb,
  createVehicleDb,
  deleteHubDb,
  insertDutyLogDb,
  insertFuelLogDb,
  loadWorkspaceState,
  mapUiStepToDispatchStatus,
  mapUiTripStatusToDispatchStatus,
  recordBookingAdvanceDb,
  recordInvoicePaymentDb,
  renewVehicleDocDb,
  resetDriverPasswordViaAdminApi,
  resolveAuthContext,
  signOutSupabase,
  submitAgencyOnboardingRequest,
  toggleDriverStatusViaAdminApi,
  toggleIntegrationDb,
  updateBookingStatusDb,
  updateCompanySettingsDb,
  updateDriverDb,
  updateLeadStageDb,
  upsertDriverAttendanceDb,
} from './services/supabaseFleetService';
import type {
  AttendanceStatus,
  AuthContext,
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
  SuperAdminRoute,
  TripStatus,
} from './types/fleet';

interface ParsedRoute {
  area:
    | 'landing'
    | 'design'
    | 'privacy'
    | 'terms'
    | 'signup'
    | 'login'
    | 'auth-callback'
    | 'pending-approval'
    | 'super-admin'
    | 'office'
    | 'driver';
  officeView: OfficeViewId;
  bookingTab: BookingTab;
  bookingId?: string;
  driverTab: DriverTab;
  logsTab: LogsTab;
  integrationsTab: IntegrationsSettingsTab;
  driverRoute: DriverPortalRoute;
  superAdminRoute?: SuperAdminRoute;
  superAdminTenantId?: string;
}

function parsePathname(pathname: string): ParsedRoute {
  const pathOnly = pathname.split('?')[0].split('#')[0];
  const clean = pathOnly.replace(/\/+$/, '') || '/';

  const baseSuperAdmin: SuperAdminRoute = '/super-admin/dashboard';

  if (clean === '/') {
    return {
      area: 'landing',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute: baseSuperAdmin,
    };
  }

  if (clean === '/design') {
    return {
      area: 'design',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute: baseSuperAdmin,
    };
  }

  if (clean === '/privacy' || clean === '/terms') {
    return {
      area: clean === '/privacy' ? 'privacy' : 'terms',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute: baseSuperAdmin,
    };
  }

  if (clean === '/auth/callback') {
    return {
      area: 'auth-callback',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute: baseSuperAdmin,
    };
  }

  if (clean === '/pending-approval') {
    return {
      area: 'pending-approval',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute: baseSuperAdmin,
    };
  }

  if (clean === '/admin/approvals' || clean.startsWith('/super-admin')) {
    let superAdminRoute: SuperAdminRoute = '/super-admin/dashboard';
    let superAdminTenantId: string | undefined;

    if (clean === '/admin/approvals' || clean === '/super-admin/approvals') {
      superAdminRoute = '/super-admin/approvals';
    } else if (clean === '/super-admin/tenants') {
      superAdminRoute = '/super-admin/tenants';
    } else if (clean.startsWith('/super-admin/tenants/')) {
      superAdminRoute = '/super-admin/tenants';
      superAdminTenantId = clean.replace('/super-admin/tenants/', '').trim() || undefined;
    } else if (clean === '/super-admin/audit') {
      superAdminRoute = '/super-admin/audit';
    }

    return {
      area: 'super-admin',
      officeView: 'office-dashboard',
      bookingTab: 'create',
      driverTab: 'directory',
      logsTab: 'duty',
      integrationsTab: 'integrations',
      driverRoute: '/driver/home',
      superAdminRoute,
      superAdminTenantId,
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
  if (clean === '/office/hubs') {
    return {
      area: 'office',
      officeView: 'hubs',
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
  hubs: 'Hubs & Areas',
  'drivers-attendance': 'Drivers & Attendance',
  'logs-billing': 'Logs & Billing',
  'reports-analytics': 'Reports & Analytics',
  'integrations-settings': 'Integrations & Settings',
};

export default function App() {
  const [state, setState] = useState<FleetAppState>(EMPTY_FLEET_STATE);
  const [authContext, setAuthContext] = useState<AuthContext>({ status: 'unauthenticated' });
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState<boolean>(false);

  const currentUser: AuthUser | null =
    authContext.status === 'workspace_member' || authContext.status === 'platform_admin'
      ? authContext.user
      : null;
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });

  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isNewBookingDrawerOpen, setIsNewBookingDrawerOpen] = useState(false);
  const [drawerPrefill, setDrawerPrefill] = useState<NewBookingPrefill | null>(null);
  const [payModalState, setPayModalState] = useState<{ open: boolean; invoiceId?: string }>({ open: false });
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

  const refreshAuthContext = async (): Promise<AuthContext> => {
    const ctx = await resolveAuthContext();
    setAuthContext(ctx);
    return ctx;
  };

  // Hydrate Supabase Auth session on mount and subscribe to auth changes
  useEffect(() => {
    let mounted = true;
    const initAuth = async () => {
      try {
        const ctx = await resolveAuthContext();
        if (mounted) {
          setAuthContext(ctx);
        }
      } catch {
        if (mounted) setAuthContext({ status: 'unauthenticated' });
      } finally {
        if (mounted) setAuthReady(true);
      }
    };
    initAuth();

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: sub } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_OUT') {
        if (mounted) {
          setAuthContext({ status: 'unauthenticated' });
          setState(EMPTY_FLEET_STATE);
        }
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        const ctx = await resolveAuthContext();
        if (mounted) {
          setAuthContext(ctx);
        }
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load tenant-scoped workspace data via TanStack Query with caching
  const queryClient = useQueryClient();
  const activeMember =
    authContext.status === 'workspace_member' ? authContext.user : null;

  const workspaceQuery = useQuery({
    queryKey: queryKeys.workspace(
      activeMember?.id ?? 'anon',
      activeMember?.company_id ?? 'none'
    ),
    queryFn: () => loadWorkspaceState(activeMember!),
    enabled: Boolean(activeMember),
  });

  useEffect(() => {
    if (workspaceQuery.data) {
      setState(workspaceQuery.data);
    }
  }, [workspaceQuery.data]);

  useEffect(() => {
    setIsWorkspaceLoading(workspaceQuery.isFetching);
  }, [workspaceQuery.isFetching]);

  useEffect(() => {
    if (workspaceQuery.error) {
      showToast(
        workspaceQuery.error instanceof Error
          ? workspaceQuery.error.message
          : 'Failed to load workspace data.'
      );
    }
  }, [workspaceQuery.error]);

  useEffect(() => {
    if (authContext.status === 'unauthenticated') {
      queryClient.removeQueries({ queryKey: ['workspace'] });
    }
  }, [authContext.status, queryClient]);

  // Handle /auth/callback OAuth redirect cleanly (never fall back to old demo page)
  useEffect(() => {
    if (!authReady) return;
    const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    if (clean !== '/auth/callback') return;

    const params = new URLSearchParams(window.location.search);
    const intent = params.get('intent') || 'login';

    const handleCallback = async () => {
      const ctx = await refreshAuthContext();
      if (ctx.status === 'platform_admin') {
        navigateRoute('/super-admin/dashboard', true);
      } else if (ctx.status === 'workspace_member') {
        navigateRoute(
          ctx.user.role === 'driver' ? '/driver/home' : '/office/dashboard',
          true
        );
      } else if (ctx.status === 'pending_approval') {
        navigateRoute('/pending-approval', true);
      } else if (ctx.status === 'suspended') {
        await signOutSupabase();
        setAuthContext({ status: 'unauthenticated' });
        navigateRoute('/login?error=suspended', true);
      } else if (ctx.status === 'unassigned') {
        if (intent === 'signup') {
          navigateRoute('/signup', true);
        } else {
          const emailParam = ctx.email ? `&email=${encodeURIComponent(ctx.email)}` : '';
          await signOutSupabase();
          setAuthContext({ status: 'unauthenticated' });
          navigateRoute(`/login?error=unassigned${emailParam}`, true);
        }
      } else {
        navigateRoute('/login?error=unassigned', true);
      }
    };

    handleCallback();
  }, [authReady, pathname]);

  // Strict RBAC route guards
  useEffect(() => {
    if (!authReady) return;
    const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    if (clean === '/auth/callback' || clean === '/privacy' || clean === '/terms') return;

    if (authContext.status === 'unauthenticated') {
      if (
        clean !== '/' &&
        clean !== '/login' &&
        clean !== '/signup' &&
        clean !== '/driver/login'
      ) {
        navigateRoute(clean.startsWith('/driver') ? '/driver/login' : '/login', true);
      }
      return;
    }

    if (authContext.status === 'unassigned') {
      if (clean !== '/signup') {
        navigateRoute('/signup', true);
      }
      return;
    }

    if (authContext.status === 'suspended') {
      signOutSupabase().then(() => {
        setAuthContext({ status: 'unauthenticated' });
        navigateRoute('/login?error=suspended', true);
      });
      return;
    }

    if (authContext.status === 'pending_approval') {
      if (clean !== '/pending-approval') {
        navigateRoute('/pending-approval', true);
      }
      return;
    }

    if (authContext.status === 'platform_admin') {
      if (!clean.startsWith('/super-admin/')) {
        navigateRoute('/super-admin/dashboard', true);
      }
      return;
    }

    // Authenticated workspace member: never serve the old landing/demo page
    if (authContext.user.role === 'driver') {
      if (!clean.startsWith('/driver/') || clean === '/driver/login') {
        navigateRoute('/driver/home', true);
      }
    } else {
      if (!clean.startsWith('/office/')) {
        navigateRoute('/office/dashboard', true);
      }
    }
  }, [authReady, authContext, pathname]);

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
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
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

  const handleLoginSuccess = (ctx: AuthContext) => {
    setAuthContext(ctx);
    if (ctx.status === 'platform_admin') {
      navigateRoute('/super-admin/dashboard');
      showToast('Signed in to AarGa Hub Super Admin');
    } else if (ctx.status === 'pending_approval') {
      navigateRoute('/pending-approval');
      showToast('Your agency application is under verification');
    } else if (ctx.status === 'workspace_member') {
      if (ctx.user.role === 'driver') {
        navigateRoute('/driver/home');
        showToast(`Signed in as ${ctx.user.name}`);
      } else {
        navigateRoute('/office/dashboard');
        showToast(`Signed in as ${ctx.user.name}`);
      }
    }
  };

  const handleSignupSubmit = async (payload: {
    legalName: string;
    tradeName: string;
    ownerName: string;
    email: string;
    phone: string;
    city: string;
    stateName: string;
    gstin: string;
    fleetSize: number;
    password: string;
  }) => {
    const nextCtx = await submitAgencyOnboardingRequest(payload);
    setAuthContext(nextCtx);
    navigateRoute('/pending-approval');
    showToast(`Application submitted for ${payload.legalName}`);
  };

  const handleLogout = async () => {
    const wasDriver = currentUser?.role === 'driver';
    await signOutSupabase();
    setAuthContext({ status: 'unauthenticated' });
    setState(EMPTY_FLEET_STATE);
    navigateRoute(wasDriver ? '/driver/login' : '/login');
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

  const handleMoveLeadStage = async (leadId: string, nextStage: LeadStage) => {
    try {
      await updateLeadStageDb(state.company.company_id, leadId, nextStage);
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === leadId ? { ...l, stage: nextStage } : l
        ),
      }));
      showToast(`Lead moved to ${nextStage}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update lead stage.');
    }
  };

  const handleConvertLeadToBooking = async (lead: LeadItem) => {
    try {
      await updateLeadStageDb(state.company.company_id, lead.id, 'Converted');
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to convert lead.');
    }
  };

  const handleAddLead = async (payload: Omit<LeadItem, 'id' | 'company_id'>) => {
    try {
      const newLead = await createLeadDb(state.company.company_id, payload);
      setState((prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
      }));
      showToast(`Lead added: ${payload.company}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add lead.');
    }
  };

  const handleCreateBooking = async (payload: {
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
  }) => {
    try {
      const { trip, invoice } = await createBookingWithInvoiceDb(
        state.company.company_id,
        state.company.invoice_prefix,
        { trips: state.trips.length, invoices: state.invoices.length },
        payload,
        {
          cgst_enabled: state.company.cgst_enabled,
          cgst_rate: state.company.cgst_rate,
          sgst_enabled: state.company.sgst_enabled,
          sgst_rate: state.company.sgst_rate,
          igst_enabled: state.company.igst_enabled,
          igst_rate: state.company.igst_rate,
        }
      );
      setState((prev) => ({
        ...prev,
        trips: [trip, ...prev.trips],
        invoices: [invoice, ...prev.invoices],
        selectedBookingId: trip.id,
      }));
      setBookingPrefill(null);
      showToast(`Created ${trip.bookingCode} (Loading) & invoice ${invoice.invoiceNumber}`);
      return trip;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create booking.';
      showToast(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleUpdateTripStatus = async (tripId: string, status: TripStatus) => {
    const syncedStep: DriverTripStep =
      status === 'Loading at Dock 3'
        ? 'Loading'
        : status === 'Dispatched'
          ? 'Accepted'
          : status === 'Delivered'
            ? 'Delivered'
            : 'En Route';
    try {
      await updateBookingStatusDb(
        state.company.company_id,
        tripId,
        mapUiTripStatusToDispatchStatus(status)
      );
      setState((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId
            ? { ...t, status, driverStep: syncedStep }
            : t
        ),
      }));
      showToast(`Trip status updated to ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update trip status.');
    }
  };

  const handleRecordAdvance = async (tripId: string, additionalAdvance: number) => {
    const target = state.trips.find((t) => t.id === tripId);
    if (!target) return;
    const nextAdvance = Math.min(
      target.totalPayable,
      target.advancePaid + additionalAdvance
    );
    try {
      await recordBookingAdvanceDb(state.company.company_id, tripId, nextAdvance);
      setState((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId ? { ...t, advancePaid: nextAdvance } : t
        ),
      }));
      showToast('Advance payment recorded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record advance.');
    }
  };

  const handleAddVehicle = async (payload: {
    regNumber: string;
    type: string;
    assignedDriver: string;
    fcExpiry: string;
    permitExpiry: string;
    insuranceExpiry: string;
  }) => {
    try {
      const newVehicle = await createVehicleDb(state.company.company_id, payload);
      setState((prev) => ({
        ...prev,
        vehicles: [newVehicle, ...prev.vehicles],
      }));
      showToast(`Registered ${newVehicle.regNumber}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to register vehicle.');
    }
  };

  const handleRenewVehicleDoc = async (vehicleId: string) => {
    try {
      const { fcExpiry, permitExpiry } = await renewVehicleDocDb(
        state.company.company_id,
        vehicleId
      );
      setState((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId
            ? {
                ...v,
                status: 'Active',
                complianceNote: `Renewed • Valid till ${fcExpiry}`,
                fcExpiry,
                permitExpiry,
              }
            : v
        ),
      }));
      showToast('Vehicle compliance marked renewed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to renew vehicle docs.');
    }
  };

  const handleAddDriver = async (payload: {
    name: string;
    mobile: string;
    email: string;
    licenseNumber: string;
    licenseExpiry: string;
    bankDetails: string;
    salaryType: 'monthly' | 'trip_based';
    salaryPackage: string;
    baseSalary: number;
    assignedVehicle: string;
    corridorOrHub: string;
  }) => {
    try {
      const { driver, credentials } = await createDriverViaAdminApi(payload);
      setState((prev) => ({
        ...prev,
        drivers: [driver, ...prev.drivers],
      }));
      setBottomSheet({
        type: 'driver-credentials',
        credentials,
      });
      showToast(`Created driver account ${driver.username}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create driver.');
    }
  };

  const handleResetDriverPassword = async (driverId: string) => {
    try {
      const credentials = await resetDriverPasswordViaAdminApi(driverId);
      setBottomSheet({
        type: 'driver-credentials',
        credentials,
      });
      showToast(`Password reset for ${credentials.username}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset password.');
    }
  };

  const handleEditDriver = async (
    driverId: string,
    payload: {
      name: string;
      mobile: string;
      licenseNumber: string;
      licenseExpiry: string;
      salaryType: 'monthly' | 'trip_based';
      baseSalary: number;
      assignedVehicleReg: string;
    }
  ) => {
    try {
      const updated = await updateDriverDb(
        state.company.company_id,
        driverId,
        payload
      );
      setState((prev) => ({
        ...prev,
        drivers: prev.drivers.map((d) =>
          d.id === driverId
            ? {
                ...d,
                name: payload.name,
                mobile: payload.mobile,
                licenseNumber: payload.licenseNumber,
                licenseExpiry: payload.licenseExpiry,
                salaryPackage: updated.salaryPackage,
                assignedVehicle: updated.assignedVehicleReg,
              }
            : d
        ),
      }));
      showToast(`Updated driver ${payload.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update driver.');
    }
  };

  const handleToggleDriverAccountStatus = async (driverId: string) => {
    const target = state.drivers.find((d) => d.id === driverId);
    if (!target) return;
    try {
      const nextStatus = await toggleDriverStatusViaAdminApi(driverId);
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update driver status.');
    }
  };

  const handleSetDriverAttendanceDate = async (
    driverId: string,
    dateIso: string,
    status: AttendanceStatus
  ) => {
    const drv = state.drivers.find((d) => d.id === driverId);
    try {
      const saved = await upsertDriverAttendanceDb(
        state.company.company_id,
        driverId,
        status,
        undefined,
        dateIso
      );
      setState((prev) => {
        const exists = prev.attendance.some(
          (a) => a.driverId === driverId && a.date === dateIso
        );
        const updated = exists
          ? prev.attendance.map((item) =>
              item.driverId === driverId && item.date === dateIso
                ? { ...saved, driverName: drv?.name || item.driverName }
                : item
            )
          : [
              { ...saved, driverName: drv?.name || 'Driver' },
              ...prev.attendance,
            ];
        return { ...prev, attendance: updated };
      });
      showToast(`Marked ${drv?.name || 'Driver'} as ${status} (${dateIso})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save attendance.');
    }
  };

  const handleUpdateAttendanceStatus = async (
    recordId: string,
    status: AttendanceStatus
  ) => {
    const rec = state.attendance.find((a) => a.id === recordId);
    if (!rec) return;
    try {
      const saved = await upsertDriverAttendanceDb(
        state.company.company_id,
        rec.driverId,
        status
      );
      setState((prev) => ({
        ...prev,
        attendance: prev.attendance.map((item) =>
          item.id === recordId
            ? { ...saved, driverName: item.driverName }
            : item
        ),
      }));
      showToast(`Updated ${rec.driverName} to ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update attendance.');
    }
  };

  const handleAddFuelLog = async (payload: {
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    odometerKm: number;
    distanceCovered: number;
  }) => {
    const fallbackDriverId = state.drivers[0]?.id;
    if (!fallbackDriverId) {
      showToast('Add a driver before logging diesel fills.');
      return;
    }
    try {
      const saved = await insertFuelLogDb(
        state.company.company_id,
        state.company.min_mileage_km_l,
        {
          driverId: fallbackDriverId,
          vehicleReg: payload.vehicleReg,
          liters: payload.liters,
          fuelCost: payload.fuelCost,
          odometerKm: payload.odometerKm,
          distanceCovered: payload.distanceCovered,
        }
      );
      setState((prev) => ({
        ...prev,
        fuelLogs: [saved, ...prev.fuelLogs],
      }));
      showToast(`Logged ${saved.liters}L diesel (${saved.efficiencyKmPerL.toFixed(2)} km/L)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save fuel log.');
    }
  };

  const handleUpdateOdometer = async (payload: {
    vehicleReg: string;
    endKm: number;
    markCompleted: boolean;
  }) => {
    const existing = state.dutyLogs.find((d) => d.vehicleReg === payload.vehicleReg);
    const driverId = existing?.driverId || state.drivers[0]?.id;
    if (!driverId) {
      showToast('Add a driver before logging odometer updates.');
      return;
    }
    try {
      const saved = await insertDutyLogDb(state.company.company_id, {
        driverId,
        vehicleReg: payload.vehicleReg,
        startKm: existing?.startKm ?? Math.max(0, payload.endKm - 120),
        endKm: payload.endKm,
        markCompleted: payload.markCompleted,
      });
      setState((prev) => ({
        ...prev,
        dutyLogs: [saved, ...prev.dutyLogs],
      }));
      showToast(`Odometer updated for ${payload.vehicleReg}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update odometer.');
    }
  };

  const handleRecordInvoicePayment = async (
    invoiceId: string,
    paymentAmount: number
  ) => {
    const target = state.invoices.find((inv) => inv.id === invoiceId);
    if (!target) return;
    const nextPaid = Math.min(
      target.total,
      (target.paidAmount || 0) + Math.max(0, paymentAmount)
    );
    try {
      const res = await recordInvoicePaymentDb(
        state.company.company_id,
        invoiceId,
        nextPaid,
        target.total
      );
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? { ...inv, paidAmount: res.paidAmount, status: res.status }
            : inv
        ),
      }));
      showToast(
        res.status === 'Paid'
          ? 'Invoice marked as Paid'
          : `Partial payment recorded (${res.paidAmount.toLocaleString('en-IN')})`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record invoice payment.');
    }
  };

  const handleAddHub = async (payload: {
    name: string;
    city: string;
    address: string;
  }) => {
    try {
      const saved = await createHubDb(state.company.company_id, payload);
      setState((prev) => ({
        ...prev,
        hubs: [saved, ...prev.hubs],
      }));
      showToast(`Hub added: ${saved.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add hub.');
    }
  };

  const handleDeleteHub = async (hubId: string) => {
    try {
      await deleteHubDb(state.company.company_id, hubId);
      setState((prev) => ({
        ...prev,
        hubs: prev.hubs.filter((h) => h.id !== hubId),
      }));
      showToast('Hub removed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete hub.');
    }
  };

  const handleToggleIntegration = async (id: string) => {
    const target = state.integrations.find((item) => item.id === id);
    if (!target) return;
    const nextEnabled = !target.enabled;
    try {
      await toggleIntegrationDb(state.company.company_id, target.name, nextEnabled);
      setState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((item) =>
          item.id === id
            ? {
                ...item,
                enabled: nextEnabled,
                lastSynced: nextEnabled ? 'Connected' : 'Paused',
              }
            : item
        ),
      }));
      showToast(`${target.name} ${nextEnabled ? 'enabled' : 'paused'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle integration.');
    }
  };

  const handleSaveCompanySettings = async (updated: CompanyWorkspace) => {
    try {
      await updateCompanySettingsDb(updated);
      setState((prev) => ({
        ...prev,
        company: updated,
      }));
      showToast('Company workspace settings saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save company settings.');
    }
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

  const handleResolveExpiryAlert = async (alertId: string) => {
    const target = state.expiryAlerts.find((a) => a.id === alertId);
    const vehicle =
      target && !target.isDriver
        ? state.vehicles.find((v) => v.regNumber === target.subject)
        : undefined;

    try {
      if (vehicle) {
        const { fcExpiry, permitExpiry } = await renewVehicleDocDb(
          state.company.company_id,
          vehicle.id
        );
        setState((prev) => ({
          ...prev,
          expiryAlerts: prev.expiryAlerts.filter((a) => a.id !== alertId),
          vehicles: prev.vehicles.map((v) =>
            v.id === vehicle.id
              ? {
                  ...v,
                  status: 'Active',
                  complianceNote: `Renewed • Valid till ${fcExpiry}`,
                  fcExpiry,
                  permitExpiry,
                }
              : v
          ),
        }));
      } else {
        setState((prev) => ({
          ...prev,
          expiryAlerts: prev.expiryAlerts.filter((a) => a.id !== alertId),
        }));
      }
      showToast('Compliance alert cleared');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to renew compliance.');
    }
  };

  // ==================== DRIVER PORTAL MUTATIONS ====================

  const handleDriverPunchAttendance = async (driverId: string, action: 'in' | 'out') => {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const driverObj = state.drivers.find((d) => d.id === driverId);
    try {
      const saved = await upsertDriverAttendanceDb(
        state.company.company_id,
        driverId,
        'Present',
        action
      );
      setState((prev) => {
        const exists = prev.attendance.some((a) => a.driverId === driverId);
        const updated = exists
          ? prev.attendance.map((a) =>
              a.driverId === driverId
                ? { ...saved, driverName: driverObj?.name || a.driverName }
                : a
            )
          : [
              { ...saved, driverName: driverObj?.name || currentUser?.name || 'Driver' },
              ...prev.attendance,
            ];
        return { ...prev, attendance: updated };
      });

      showToast(
        action === 'in'
          ? `Checked in at ${nowTime} (Synced to Office)`
          : `Checked out at ${nowTime} (Synced to Office)`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to punch attendance.');
    }
  };

  const handleDriverAdvanceTripStep = async (tripId: string, nextStep: DriverTripStep) => {
    const mappedOfficeStatus = mapDriverStepToOfficeStatus(nextStep);
    try {
      await updateBookingStatusDb(
        state.company.company_id,
        tripId,
        mapUiStepToDispatchStatus(nextStep)
      );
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update trip status.');
    }
  };

  const handleDriverSubmitOdometer = async (payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    photoDataUrl?: string;
  }) => {
    try {
      const saved = await insertDutyLogDb(state.company.company_id, {
        driverId: payload.driverId,
        vehicleReg: payload.vehicleReg,
        startKm: payload.startKm,
        endKm: payload.endKm,
      });
      setState((prev) => ({
        ...prev,
        dutyLogs: [{ ...saved, photoDataUrl: payload.photoDataUrl }, ...prev.dutyLogs],
      }));
      showToast(
        `Odometer synced (${(saved.endKm - saved.startKm).toLocaleString('en-IN')} km)`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit odometer log.');
    }
  };

  const handleDriverSubmitFuel = async (payload: {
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

    try {
      const saved = await insertFuelLogDb(
        state.company.company_id,
        state.company.min_mileage_km_l,
        {
          driverId: payload.driverId,
          vehicleReg: payload.vehicleReg,
          liters: payload.liters,
          fuelCost: payload.fuelCost,
          distanceCovered: estDistance,
          odometerKm: payload.odometerKm,
          stationName: payload.stationName,
          receiptPhotoUrl: payload.receiptPhotoUrl,
        }
      );
      setState((prev) => ({
        ...prev,
        fuelLogs: [saved, ...prev.fuelLogs],
      }));
      showToast(`Fuel entry saved (${saved.liters}L · ${saved.efficiencyKmPerL.toFixed(2)} km/L)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save fuel log.');
    }
  };

  // ==================== RENDER BY ROUTE AREA ====================

  if (parsed.area === 'design') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <DesignSystemView onNavigateRoute={navigateRoute} />
      </Suspense>
    );
  }

  if (!authReady || parsed.area === 'auth-callback') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body text-body-md">
        Completing secure authentication...
      </div>
    );
  }

  if (parsed.area === 'landing' && authContext.status === 'unauthenticated') {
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

  if (parsed.area === 'privacy' || parsed.area === 'terms') {
    return (
      <LegalPageView
        page={parsed.area}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onNavigateRoute={navigateRoute}
      />
    );
  }

  if (parsed.area === 'signup') {
    const prefillGoogleUser =
      authContext.status === 'unassigned'
        ? { email: authContext.email, fullName: authContext.fullName }
        : null;
    return (
      <>
        <SignupView
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onNavigateRoute={navigateRoute}
          prefillGoogleUser={prefillGoogleUser}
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
    const cleanLogin =
      pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/login';
    const searchParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const urlError = searchParams?.get('error') || null;
    const urlEmail = searchParams?.get('email') || '';
    const initialError =
      urlError === 'unassigned'
        ? `Your email${urlEmail ? ` (${urlEmail})` : ''} is not registered yet. Agency Owners can click "Create a workspace" below to register, or ask your Agency Admin to add your account.`
        : urlError === 'suspended'
          ? 'Your agency workspace is currently suspended by AarGa Hub. Contact support@aarga.org.'
          : null;

    return (
      <>
        <LoginGatewayView
          state={state}
          driverOnly={cleanLogin === '/driver/login'}
          initialError={initialError}
          showRegisterCta={urlError === 'unassigned'}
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

  if (parsed.area === 'pending-approval' && authContext.status === 'pending_approval') {
    return (
      <>
        <PendingApprovalView
          request={authContext.request}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onRefreshStatus={async () => {
            const ctx = await refreshAuthContext();
            if (ctx.status === 'workspace_member') {
              navigateRoute('/office/dashboard', true);
              showToast('Your agency has been approved!');
            } else {
              showToast('Still under verification');
            }
          }}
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

  if (parsed.area === 'super-admin' && authContext.status === 'platform_admin') {
    return (
      <>
        <Suspense fallback={<RouteLoadingFallback />}>
          <SuperAdminView
            route={parsed.superAdminRoute || '/super-admin/dashboard'}
            tenantDetailId={parsed.superAdminTenantId}
            currentUser={authContext.user}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            onNavigateSuperAdmin={(path) => navigateRoute(path)}
            onLogout={handleLogout}
            onShowToast={showToast}
          />
        </Suspense>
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
    const loggedDriver: Driver =
      state.drivers.find(
        (d) => d.id === currentUser.driver_id || d.id === currentUser.id
      ) ||
      state.drivers[0] || {
        id: currentUser.driver_id || currentUser.id,
        company_id: currentUser.company_id,
        role: 'driver',
        name: currentUser.name,
        mobile: currentUser.phone,
        email: currentUser.email,
        licenseNumber: '—',
        licenseExpiry: '',
        bankDetails: '—',
        salaryPackage: '—',
        assignedVehicle: 'Unassigned',
        corridorOrHub: state.company.hub_city,
        complianceStatus: 'HMV Valid',
        username: currentUser.username,
        tempPassword: '',
        accountStatus: 'Active',
      };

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
        <Suspense fallback={<RouteLoadingFallback />}>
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
        </Suspense>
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

  // Office Portal (/office/*) — Frosted AarFleetShell matching AarFleet-preview.html
  const unreadAlertsCount =
    state.expiryAlerts.length +
    state.invoices.filter((i) => i.status === 'Overdue' && i.total > (i.paidAmount || 0)).length;

  return (
    <>
      <AarFleetShell
        currentView={parsed.officeView}
        company={state.company}
        currentUser={currentUser}
        unreadAlertsCount={unreadAlertsCount}
        onNavigateOffice={(path) => navigateRoute(path)}
        onNewBooking={() => {
          setDrawerPrefill(null);
          setIsNewBookingDrawerOpen(true);
        }}
        onOpenSearch={() => setIsGlobalSearchOpen(true)}
        onLogout={handleLogout}
      >
        {isWorkspaceLoading && (
          <div
            style={{
              marginBottom: 12,
              padding: '8px 14px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.75)',
              border: '1px solid var(--line)',
              fontSize: 13,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--violet)',
                display: 'inline-block',
              }}
            />
            Syncing workspace data…
          </div>
        )}
        <Suspense fallback={<RouteLoadingFallback />}>
          <div>
            {parsed.officeView === 'office-dashboard' && (
              <OfficeDashboardView
                vehicles={state.vehicles}
                trips={state.trips}
                leads={state.leads}
                invoices={state.invoices}
                expiryAlerts={state.expiryAlerts}
                userName={currentUser.name}
                companyName={state.company.name}
                onNavigateOffice={(path) => navigateRoute(path)}
                onOpenExpiryAction={(alertId) =>
                  setBottomSheet({ type: 'expiry-action', alertId })
                }
              />
            )}

            {parsed.officeView === 'leads' && (
              <BookingsTripsView
                activeTab="next"
                initialSection="leads"
                trips={state.trips}
                leads={state.leads}
                selectedBookingId={state.selectedBookingId}
                vehicles={state.vehicles}
                drivers={state.drivers}
                hubs={state.hubs}
                company={state.company}
                prefillDraft={bookingPrefill}
                onNavigateOffice={(path) => navigateRoute(path)}
                onCreateBooking={handleCreateBooking}
                onUpdateTripStatus={handleUpdateTripStatus}
                onRecordAdvance={handleRecordAdvance}
                onMoveLeadStage={handleMoveLeadStage}
                onOpenAddLead={() => setBottomSheet({ type: 'add-lead' })}
                onConvertLeadToBooking={(lead) => {
                  const [from, to] = lead.route.split(/→| to /i).map((s) => s.trim());
                  setDrawerPrefill({
                    consignee: lead.company,
                    pickup: from || '',
                    delivery: to || '',
                    baseFreight: lead.estimatedValue || 0,
                  });
                  setIsNewBookingDrawerOpen(true);
                }}
              />
            )}

            {parsed.officeView === 'bookings-trips' && (
              <BookingsTripsView
                activeTab={parsed.bookingTab}
                trips={state.trips}
                leads={state.leads}
                selectedBookingId={parsed.bookingId || state.selectedBookingId}
                vehicles={state.vehicles}
                drivers={state.drivers}
                hubs={state.hubs}
                company={state.company}
                prefillDraft={bookingPrefill}
                onNavigateOffice={(path) => navigateRoute(path)}
                onCreateBooking={handleCreateBooking}
                onUpdateTripStatus={handleUpdateTripStatus}
                onRecordAdvance={handleRecordAdvance}
                onMoveLeadStage={handleMoveLeadStage}
                onOpenAddLead={() => setBottomSheet({ type: 'add-lead' })}
                onConvertLeadToBooking={(lead) => {
                  const [from, to] = lead.route.split(/→| to /i).map((s) => s.trim());
                  setDrawerPrefill({
                    consignee: lead.company,
                    pickup: from || '',
                    delivery: to || '',
                    baseFreight: lead.estimatedValue || 0,
                  });
                  setIsNewBookingDrawerOpen(true);
                }}
              />
            )}

            {parsed.officeView === 'fleet-management' && (
              <FleetView
                vehicles={state.vehicles}
                trips={state.trips}
                fuelLogs={state.fuelLogs}
                onOpenAddVehicle={() => setBottomSheet({ type: 'add-vehicle' })}
                onSelectVehicle={(vehicleId) =>
                  setBottomSheet({ type: 'vehicle-detail', vehicleId })
                }
              />
            )}

            {parsed.officeView === 'hubs' && (
              <HubsView
                hubs={state.hubs}
                onAddHub={handleAddHub}
                onDeleteHub={handleDeleteHub}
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
                onSetDriverAttendanceDate={handleSetDriverAttendanceDate}
                onEditDriver={handleEditDriver}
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
                onOpenRecordPayment={(invoiceId) =>
                  setPayModalState({ open: true, invoiceId })
                }
                onPrintInvoicePdf={(inv) =>
                  printInvoiceReceiptPdf(inv, state.company)
                }
              />
            )}

            {parsed.officeView === 'reports-analytics' && (
              <ReportsAnalyticsView
                invoices={state.invoices}
                fuelLogs={state.fuelLogs}
                trips={state.trips}
                dutyLogs={state.dutyLogs}
                vehicles={state.vehicles}
              />
            )}

            {parsed.officeView === 'integrations-settings' && (
              <IntegrationsSettingsView
                activeTab={parsed.integrationsTab}
                integrations={state.integrations}
                company={state.company}
                currentUser={currentUser}
                isDark={isDark}
                invoices={state.invoices}
                onNavigateOffice={(path) => navigateRoute(path)}
                onToggleTheme={handleToggleTheme}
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
        </Suspense>
      </AarFleetShell>

      <NewBookingDrawer
        open={isNewBookingDrawerOpen}
        onClose={() => setIsNewBookingDrawerOpen(false)}
        trips={state.trips}
        vehicles={state.vehicles}
        drivers={state.drivers}
        hubs={state.hubs}
        company={state.company}
        prefill={drawerPrefill}
        onCreateBooking={handleCreateBooking}
        onNavigateOffice={(path) => navigateRoute(path)}
      />

      <RecordPaymentModal
        open={payModalState.open}
        initialInvoiceId={payModalState.invoiceId}
        invoices={state.invoices}
        onClose={() => setPayModalState({ open: false })}
        onSavePayment={handleRecordInvoicePayment}
      />

      <GlobalSearchModal
        open={isGlobalSearchOpen}
        onClose={() => setIsGlobalSearchOpen(false)}
        state={state}
        role={currentUser.role}
        onNavigateOffice={(path) => navigateRoute(path)}
        onSelectVehicle={(vehicleId) =>
          setBottomSheet({ type: 'vehicle-detail', vehicleId })
        }
        onSelectInvoice={(invoiceId) =>
          setPayModalState({ open: true, invoiceId })
        }
      />

      <BottomSheetModal
        sheet={bottomSheet}
        state={state}
        onClose={() => setBottomSheet({ type: 'closed' })}
        onUpdateTripStatus={handleUpdateTripStatus}
        onRecordInvoicePayment={handleRecordInvoicePayment}
        onAddFuelLog={handleAddFuelLog}
        onUpdateOdometer={handleUpdateOdometer}
        onAddLead={handleAddLead}
        onAddVehicle={handleAddVehicle}
        onRenewVehicleDoc={handleRenewVehicleDoc}
        onResolveExpiryAlert={handleResolveExpiryAlert}
        onNavigateOffice={(path) => navigateRoute(path)}
      />

      {toastMessage && (
        <div role="status" aria-live="polite" className="af-toast">
          {toastMessage}
        </div>
      )}
    </>
  );
}
