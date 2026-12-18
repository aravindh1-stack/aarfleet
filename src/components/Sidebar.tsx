import React from 'react';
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
  expandedBranches: Record<string, boolean>;
  onToggleDesktopCollapse: () => void;
  onCloseMobile: () => void;
  onNavigateOffice: (path: string) => void;
  onToggleBranch: (branchId: OfficeViewId, defaultPath: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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
  expandedBranches,
  onToggleDesktopCollapse,
  onCloseMobile,
  onNavigateOffice,
  onToggleBranch,
}) => {
  const navBtnClass = (active: boolean) =>
    `w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const branchBtnClass = (active: boolean) =>
    `w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${
      active
        ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const subBtnClass = (active: boolean) =>
    `w-full text-left px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change truncate ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const labelHidden = isDesktopCollapsed ? 'lg:hidden' : '';

  const isBookingExpanded =
    expandedBranches['bookings-trips'] || currentView === 'bookings-trips';
  const isDriverExpanded =
    expandedBranches['drivers-attendance'] || currentView === 'drivers-attendance';
  const isLogsExpanded =
    expandedBranches['logs-billing'] || currentView === 'logs-billing';
  const isIntegrationsExpanded =
    expandedBranches['integrations-settings'] ||
    currentView === 'integrations-settings';

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-light-primary/40 dark:bg-dark-background/70 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed lg:sticky top-0 left-0 z-50 ${
          isDesktopCollapsed ? 'lg:w-20' : 'lg:w-64'
        } w-64 min-h-screen lg:h-screen shrink-0 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between transition-all duration-surface-enter ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto">
          <div className="flex items-center justify-between px-gutter-sm py-gutter-xs gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/dashboard')}
              className="flex items-center gap-gutter-md min-w-0 text-left"
            >
              <div className="w-9 h-9 shrink-0 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  local_shipping
                </span>
              </div>
              <span
                className={`font-headline text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface truncate ${labelHidden}`}
              >
                AarFleet
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              aria-label={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex p-gutter-xs rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isDesktopCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden p-gutter-xs rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Primary Navigation" className="flex flex-col gap-gutter-xs">
            {/* 1. Office Dashboard */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/dashboard')}
              title="Office Dashboard"
              className={navBtnClass(currentView === 'office-dashboard')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                dashboard
              </span>
              <span className={`truncate ${labelHidden}`}>Office Dashboard</span>
            </button>

            {/* 2. Leads */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/leads')}
              title="Leads"
              className={navBtnClass(currentView === 'leads')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                leaderboard
              </span>
              <span className={`truncate ${labelHidden}`}>Leads</span>
            </button>

            {/* 3. Bookings & Trips (Expandable) */}
            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('bookings-trips', '/office/bookings/new')}
                title="Bookings & Trips"
                className={branchBtnClass(currentView === 'bookings-trips')}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  add_road
                </span>
                <span className={`truncate ${labelHidden}`}>Bookings &amp; Trips</span>
                <span
                  className={`material-symbols-outlined text-[16px] ml-auto shrink-0 ${labelHidden}`}
                  aria-hidden="true"
                >
                  {isBookingExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {isBookingExpanded && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/bookings/new')}
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'create'
                    )}
                  >
                    Booking Engine
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/bookings/queue')}
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'next'
                    )}
                  >
                    Next Booking &amp; Dest.
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateOffice(`/office/bookings/${selectedBookingId || 'trip-1'}`)
                    }
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'details'
                    )}
                  >
                    Booking &amp; Bill Details
                  </button>
                </div>
              )}
            </div>

            {/* 4. Fleet & Vehicles */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/fleet')}
              title="Fleet & Vehicles"
              className={navBtnClass(currentView === 'fleet-management')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                local_shipping
              </span>
              <span className={`truncate ${labelHidden}`}>Fleet &amp; Vehicles</span>
            </button>

            {/* 5. Drivers & Attendance (Expandable) */}
            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('drivers-attendance', '/office/drivers')}
                title="Drivers & Attendance"
                className={branchBtnClass(currentView === 'drivers-attendance')}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  badge
                </span>
                <span className={`truncate ${labelHidden}`}>Drivers &amp; Attendance</span>
                <span
                  className={`material-symbols-outlined text-[16px] ml-auto shrink-0 ${labelHidden}`}
                  aria-hidden="true"
                >
                  {isDriverExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {isDriverExpanded && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/drivers')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'directory'
                    )}
                  >
                    Driver Management
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/drivers/new')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'add'
                    )}
                  >
                    Add New Driver
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/drivers/attendance')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'attendance'
                    )}
                  >
                    Driver Attendance
                  </button>
                </div>
              )}
            </div>

            {/* 6. Logs & Billing (Expandable) */}
            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('logs-billing', '/office/logs/duty')}
                title="Logs & Billing"
                className={branchBtnClass(currentView === 'logs-billing')}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  receipt_long
                </span>
                <span className={`truncate ${labelHidden}`}>Logs &amp; Billing</span>
                <span
                  className={`material-symbols-outlined text-[16px] ml-auto shrink-0 ${labelHidden}`}
                  aria-hidden="true"
                >
                  {isLogsExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {isLogsExpanded && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/logs/duty')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'duty'
                    )}
                  >
                    Duty &amp; Odometer
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/logs/fuel')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'fuel'
                    )}
                  >
                    Fuel &amp; Mileage
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/billing')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'billing'
                    )}
                  >
                    Billing &amp; Invoices
                  </button>
                </div>
              )}
            </div>

            {/* 7. Reports & Analytics */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/reports')}
              title="Reports & Analytics"
              className={navBtnClass(currentView === 'reports-analytics')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                analytics
              </span>
              <span className={`truncate ${labelHidden}`}>Reports &amp; Analytics</span>
            </button>

            {/* 8. Integrations & Settings */}
            <div>
              <button
                type="button"
                onClick={() =>
                  onToggleBranch('integrations-settings', '/office/integrations')
                }
                title="Integrations & Settings"
                className={branchBtnClass(currentView === 'integrations-settings')}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  hub
                </span>
                <span className={`truncate ${labelHidden}`}>
                  Integrations &amp; Settings
                </span>
                <span
                  className={`material-symbols-outlined text-[16px] ml-auto shrink-0 ${labelHidden}`}
                  aria-hidden="true"
                >
                  {isIntegrationsExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {isIntegrationsExpanded && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/integrations')}
                    className={subBtnClass(
                      currentView === 'integrations-settings' &&
                        integrationsTab === 'integrations'
                    )}
                  >
                    Integrations
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateOffice('/office/settings')}
                    className={subBtnClass(
                      currentView === 'integrations-settings' &&
                        integrationsTab === 'settings'
                    )}
                  >
                    Company Settings
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="p-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="rounded-md bg-light-surface-container/80 dark:bg-dark-surface-container/80 p-gutter-sm flex items-center gap-gutter-md">
            <div className="w-8 h-8 shrink-0 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
              {getInitials(currentUser.name)}
            </div>
            <div className={`min-w-0 ${labelHidden}`}>
              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                {currentUser.name}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {company.hub_city}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
