import React from 'react';
import {
  BarChart3,
  Home,
  Menu,
  Receipt,
  Route,
  Truck,
} from 'lucide-react';
import type {
  BookingTab,
  DriverTab,
  IntegrationsSettingsTab,
  LogsTab,
  OfficeViewId,
  UserRole,
} from '../types/fleet';
import {
  OFFICE_NAV_GROUPS,
  getVisibleNavGroups,
  type NavGroupId,
  type NavStateContext,
} from './officeNavConfig';
import { cn } from './ui';

interface MobileBottomNavProps {
  currentView: OfficeViewId;
  bookingTab?: BookingTab;
  driverTab?: DriverTab;
  logsTab?: LogsTab;
  integrationsTab?: IntegrationsSettingsTab;
  selectedBookingId?: string;
  role?: UserRole;
  onNavigateOffice: (path: string) => void;
  onOpenSidebar: () => void;
}

const GROUP_ICONS: Record<NavGroupId, React.ReactNode> = {
  home: <Home className="h-5 w-5" aria-hidden="true" />,
  operations: <Route className="h-5 w-5" aria-hidden="true" />,
  fleet: <Truck className="h-5 w-5" aria-hidden="true" />,
  money: <Receipt className="h-5 w-5" aria-hidden="true" />,
  'insights-settings': <BarChart3 className="h-5 w-5" aria-hidden="true" />,
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  bookingTab = 'create',
  driverTab = 'directory',
  logsTab = 'duty',
  integrationsTab = 'integrations',
  selectedBookingId = 'trip-1',
  role = 'admin',
  onNavigateOffice,
  onOpenSidebar,
}) => {
  const ctx: NavStateContext = {
    currentView,
    bookingTab,
    driverTab,
    logsTab,
    integrationsTab,
    selectedBookingId,
  };

  // Up to 4 primary role-visible groups + "More" button on mobile
  const visibleIds = getVisibleNavGroups(role).slice(0, 4);
  const items = OFFICE_NAV_GROUPS.filter((g) => visibleIds.includes(g.id));

  const gridColsClass =
    items.length === 2
      ? 'grid-cols-3'
      : items.length === 3
      ? 'grid-cols-4'
      : 'grid-cols-5';

  const itemClass = (active: boolean) =>
    cn(
      'flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1.5 rounded-ds text-[11px] font-semibold font-sans transition-colors cursor-pointer',
      active
        ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
        : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
    );

  return (
    <nav
      aria-label="Mobile Office Navigation"
      className={cn(
        'lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-2 py-1.5 grid gap-1',
        gridColsClass
      )}
    >
      {items.map((group) => {
        const active = group.isGroupActive(ctx);
        return (
          <button
            key={group.id}
            type="button"
            onClick={() => onNavigateOffice(group.defaultPath(ctx))}
            aria-current={active ? 'page' : undefined}
            className={itemClass(active)}
          >
            {GROUP_ICONS[group.id]}
            <span className="truncate max-w-full">{group.shortLabel}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenSidebar}
        className={itemClass(false)}
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
        <span>More</span>
      </button>
    </nav>
  );
};
