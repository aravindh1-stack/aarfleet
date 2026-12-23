import type {
  BookingTab,
  DriverTab,
  IntegrationsSettingsTab,
  LogsTab,
  OfficeViewId,
  UserRole,
} from '../types/fleet';

export type NavGroupId =
  | 'home'
  | 'operations'
  | 'fleet'
  | 'money'
  | 'insights-settings';

export interface NavStateContext {
  currentView: OfficeViewId;
  bookingTab: BookingTab;
  driverTab: DriverTab;
  logsTab: LogsTab;
  integrationsTab: IntegrationsSettingsTab;
  selectedBookingId: string;
}

export interface OfficeNavItem {
  id: string;
  label: string;
  path: (ctx: NavStateContext) => string;
  isActive: (ctx: NavStateContext) => boolean;
  icon:
    | 'home'
    | 'route'
    | 'plus-circle'
    | 'file-text'
    | 'target'
    | 'map-pin'
    | 'truck'
    | 'users'
    | 'user-plus'
    | 'calendar-check'
    | 'gauge'
    | 'fuel'
    | 'receipt'
    | 'bar-chart'
    | 'plug'
    | 'settings';
}

export interface OfficeNavGroup {
  id: NavGroupId;
  label: string;
  shortLabel: string;
  defaultPath: (ctx: NavStateContext) => string;
  isGroupActive: (ctx: NavStateContext) => boolean;
  items: OfficeNavItem[];
}

export const ALL_NAV_GROUPS: NavGroupId[] = [
  'home',
  'operations',
  'fleet',
  'money',
  'insights-settings',
];

/**
 * Role-based visibility matrix for the 5 Office navigation groups:
 * - Owner/Admin (and platform_admin): all 5 groups
 * - Dispatcher: Home, Operations, Fleet
 * - Accountant: Home, Money
 */
export function getVisibleNavGroups(role: UserRole): NavGroupId[] {
  if (role === 'dispatcher') {
    return ['home', 'operations', 'fleet'];
  }
  if (role === 'accountant') {
    return ['home', 'money'];
  }
  return ALL_NAV_GROUPS;
}

export function canAccessNavGroup(role: UserRole, groupId: NavGroupId): boolean {
  return getVisibleNavGroups(role).includes(groupId);
}

export const OFFICE_NAV_GROUPS: OfficeNavGroup[] = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    defaultPath: () => '/office/dashboard',
    isGroupActive: (ctx) => ctx.currentView === 'office-dashboard',
    items: [
      {
        id: 'dashboard',
        label: 'Office Dashboard',
        icon: 'home',
        path: () => '/office/dashboard',
        isActive: (ctx) => ctx.currentView === 'office-dashboard',
      },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    shortLabel: 'Operations',
    defaultPath: () => '/office/bookings/queue',
    isGroupActive: (ctx) =>
      ctx.currentView === 'bookings-trips' ||
      ctx.currentView === 'leads' ||
      ctx.currentView === 'hubs',
    items: [
      {
        id: 'active-loads',
        label: 'Active Loads & Trips',
        icon: 'route',
        path: () => '/office/bookings/queue',
        isActive: (ctx) =>
          ctx.currentView === 'bookings-trips' && ctx.bookingTab === 'next',
      },
      {
        id: 'new-booking',
        label: 'New Load Booking',
        icon: 'plus-circle',
        path: () => '/office/bookings/new',
        isActive: (ctx) =>
          ctx.currentView === 'bookings-trips' && ctx.bookingTab === 'create',
      },
      {
        id: 'trip-details',
        label: 'Trip & Bill Details',
        icon: 'file-text',
        path: (ctx) => `/office/bookings/${ctx.selectedBookingId || 'trip-1'}`,
        isActive: (ctx) =>
          ctx.currentView === 'bookings-trips' && ctx.bookingTab === 'details',
      },
      {
        id: 'leads',
        label: 'Leads',
        icon: 'target',
        path: () => '/office/leads',
        isActive: (ctx) => ctx.currentView === 'leads',
      },
      {
        id: 'hubs',
        label: 'Hubs & Areas',
        icon: 'map-pin',
        path: () => '/office/hubs',
        isActive: (ctx) => ctx.currentView === 'hubs',
      },
    ],
  },
  {
    id: 'fleet',
    label: 'Fleet',
    shortLabel: 'Fleet',
    defaultPath: () => '/office/fleet',
    isGroupActive: (ctx) =>
      ctx.currentView === 'fleet-management' ||
      ctx.currentView === 'drivers-attendance' ||
      (ctx.currentView === 'logs-billing' &&
        (ctx.logsTab === 'duty' || ctx.logsTab === 'fuel')),
    items: [
      {
        id: 'vehicles',
        label: 'Fleet & Vehicles',
        icon: 'truck',
        path: () => '/office/fleet',
        isActive: (ctx) => ctx.currentView === 'fleet-management',
      },
      {
        id: 'driver-directory',
        label: 'Drivers',
        icon: 'users',
        path: () => '/office/drivers',
        isActive: (ctx) =>
          ctx.currentView === 'drivers-attendance' && ctx.driverTab === 'directory',
      },
      {
        id: 'driver-add',
        label: 'Add New Driver',
        icon: 'user-plus',
        path: () => '/office/drivers/new',
        isActive: (ctx) =>
          ctx.currentView === 'drivers-attendance' && ctx.driverTab === 'add',
      },
      {
        id: 'driver-attendance',
        label: 'Attendance',
        icon: 'calendar-check',
        path: () => '/office/drivers/attendance',
        isActive: (ctx) =>
          ctx.currentView === 'drivers-attendance' &&
          ctx.driverTab === 'attendance',
      },
      {
        id: 'duty-logs',
        label: 'Duty & Odometer',
        icon: 'gauge',
        path: () => '/office/logs/duty',
        isActive: (ctx) =>
          ctx.currentView === 'logs-billing' && ctx.logsTab === 'duty',
      },
      {
        id: 'fuel-logs',
        label: 'Fuel & Mileage',
        icon: 'fuel',
        path: () => '/office/logs/fuel',
        isActive: (ctx) =>
          ctx.currentView === 'logs-billing' && ctx.logsTab === 'fuel',
      },
    ],
  },
  {
    id: 'money',
    label: 'Money',
    shortLabel: 'Money',
    defaultPath: () => '/office/billing',
    isGroupActive: (ctx) =>
      ctx.currentView === 'logs-billing' && ctx.logsTab === 'billing',
    items: [
      {
        id: 'billing',
        label: 'Billing & Invoices',
        icon: 'receipt',
        path: () => '/office/billing',
        isActive: (ctx) =>
          ctx.currentView === 'logs-billing' && ctx.logsTab === 'billing',
      },
    ],
  },
  {
    id: 'insights-settings',
    label: 'Insights and Settings',
    shortLabel: 'Insights',
    defaultPath: () => '/office/reports',
    isGroupActive: (ctx) =>
      ctx.currentView === 'reports-analytics' ||
      ctx.currentView === 'integrations-settings',
    items: [
      {
        id: 'reports',
        label: 'Reports & Analytics',
        icon: 'bar-chart',
        path: () => '/office/reports',
        isActive: (ctx) => ctx.currentView === 'reports-analytics',
      },
      {
        id: 'integrations',
        label: 'Integrations',
        icon: 'plug',
        path: () => '/office/integrations',
        isActive: (ctx) =>
          ctx.currentView === 'integrations-settings' &&
          ctx.integrationsTab === 'integrations',
      },
      {
        id: 'settings',
        label: 'Profile & Settings',
        icon: 'settings',
        path: () => '/office/settings',
        isActive: (ctx) =>
          ctx.currentView === 'integrations-settings' &&
          ctx.integrationsTab === 'settings',
      },
    ],
  },
];
