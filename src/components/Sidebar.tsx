import React from 'react';
import {
  BarChart3,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Fuel,
  Gauge,
  Home,
  MapPin,
  Plug,
  PlusCircle,
  Receipt,
  Route,
  Settings,
  Target,
  Truck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import {
  OFFICE_NAV_GROUPS,
  getVisibleNavGroups,
  type NavStateContext,
  type OfficeNavItem,
} from './officeNavConfig';
import { Badge, Button, cn } from './ui';
import type {
  AuthUser,
  BookingTab,
  CompanyWorkspace,
  DriverTab,
  IntegrationsSettingsTab,
  LogsTab,
  OfficeViewId,
} from '../types/fleet';

interface SidebarProps {
  currentView: OfficeViewId;
  bookingTab: BookingTab;
  driverTab: DriverTab;
  logsTab: LogsTab;
  integrationsTab: IntegrationsSettingsTab;
  selectedBookingId: string;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  isDesktopCollapsed: boolean;
  isMobileOpen: boolean;
  expandedBranches?: Record<string, boolean>;
  onToggleDesktopCollapse: () => void;
  onCloseMobile: () => void;
  onNavigateOffice: (path: string) => void;
  onToggleBranch?: (branchId: OfficeViewId, defaultPath: string) => void;
}

const ITEM_ICONS: Record<OfficeNavItem['icon'], React.ReactNode> = {
  home: <Home className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  route: <Route className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  'plus-circle': (
    <PlusCircle className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
  'file-text': (
    <FileText className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
  target: <Target className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  'map-pin': <MapPin className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  truck: <Truck className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  users: <Users className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  'user-plus': (
    <UserPlus className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
  'calendar-check': (
    <CalendarCheck className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
  gauge: <Gauge className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  fuel: <Fuel className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  receipt: <Receipt className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  'bar-chart': (
    <BarChart3 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
  plug: <Plug className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  settings: (
    <Settings className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
  ),
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  bookingTab,
  driverTab,
  logsTab,
  integrationsTab,
  selectedBookingId,
  company,
  currentUser,
  isDesktopCollapsed,
  isMobileOpen,
  onToggleDesktopCollapse,
  onCloseMobile,
  onNavigateOffice,
}) => {
  const ctx: NavStateContext = {
    currentView,
    bookingTab,
    driverTab,
    logsTab,
    integrationsTab,
    selectedBookingId,
  };

  const visibleIds = getVisibleNavGroups(currentUser.role);
  const visibleGroups = OFFICE_NAV_GROUPS.filter((g) =>
    visibleIds.includes(g.id)
  );

  const labelHidden = isDesktopCollapsed ? 'lg:hidden' : '';

  const navBtnClass = (active: boolean) =>
    cn(
      'w-full flex items-center gap-3 px-3 min-h-[44px] sm:min-h-[40px] rounded-ds text-sm font-medium font-sans text-left transition-colors duration-150 whitespace-nowrap cursor-pointer',
      isDesktopCollapsed && 'lg:justify-center lg:px-0',
      active
        ? 'bg-primary-600 text-white shadow-soft dark:bg-primary-500 dark:text-neutral-950'
        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
    );

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-neutral-950/50 backdrop-blur-[2px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Office Sidebar"
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 shrink-0 min-h-screen lg:h-screen w-[272px] font-sans',
          isDesktopCollapsed ? 'lg:w-20' : 'lg:w-[272px]',
          'bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800',
          'flex flex-col justify-between transition-all duration-200',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="p-4 flex flex-col gap-5 overflow-y-auto no-scrollbar">
          {/* Brand + collapse controls */}
          <div
            className={cn(
              'flex items-center px-1',
              isDesktopCollapsed
                ? 'lg:flex-col lg:gap-2'
                : 'justify-between gap-2'
            )}
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigateOffice('/office/dashboard')}
              className="border-transparent bg-transparent hover:bg-neutral-100 dark:bg-transparent dark:hover:bg-neutral-800 px-1.5 min-h-[40px] justify-start"
            >
              <BrandLogo
                className={
                  isDesktopCollapsed
                    ? 'h-8 w-8 object-contain shrink-0'
                    : 'h-7 w-auto object-contain shrink-0'
                }
              />
              <span
                className={cn(
                  'font-bold text-base tracking-tight text-neutral-900 dark:text-neutral-50 truncate',
                  labelHidden
                )}
              >
                AarFleet
              </span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={onToggleDesktopCollapse}
              aria-label={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex min-h-[32px] h-8 w-8 px-0 shrink-0"
            >
              {isDesktopCollapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden min-h-[40px] h-10 w-10 px-0 shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {/* 5-Group Role-Based Navigation */}
          <nav aria-label="Office Navigation" className="flex flex-col gap-5">
            {visibleGroups.map((group) => (
              <div key={group.id} className="flex flex-col gap-1">
                <p
                  className={cn(
                    'px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400',
                    labelHidden
                  )}
                >
                  {group.label}
                </p>

                {group.items.map((item) => {
                  const active = item.isActive(ctx);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigateOffice(item.path(ctx))}
                      title={item.label}
                      aria-current={active ? 'page' : undefined}
                      className={navBtnClass(active)}
                    >
                      {ITEM_ICONS[item.icon]}
                      <span className={cn('truncate', labelHidden)}>
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer workspace / role summary */}
        <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-800">
          <div
            className={cn(
              'flex flex-col gap-1',
              isDesktopCollapsed ? 'lg:items-center lg:text-center' : 'items-start'
            )}
          >
            <p
              className={cn(
                'text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate max-w-full',
                labelHidden
              )}
            >
              {company.name}
            </p>
            <div className={cn('flex items-center gap-2', labelHidden)}>
              <Badge variant="primary" size="sm">
                {currentUser.role.replace('_', ' ')}
              </Badge>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                v0.0.1
              </span>
            </div>
            {isDesktopCollapsed && (
              <span className="hidden lg:inline text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                v0.1
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
