import React from 'react';
import { BrandLogo } from './BrandLogo';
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
    `w-full flex items-center ${
      isDesktopCollapsed ? 'lg:justify-center lg:px-0' : ''
    } gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const branchBtnClass = (active: boolean) =>
    `w-full flex items-center ${
      isDesktopCollapsed ? 'lg:justify-center lg:px-0' : ''
    } gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${
      active
        ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const subBtnClass = (active: boolean) =>
    `w-full text-left px-3 py-2 rounded-md font-label text-label-md transition-colors duration-state-change truncate ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const labelHidden = isDesktopCollapsed ? 'lg:hidden' : '';

  const sectionLabelClass = `px-3 pt-3 pb-1 text-[10px] font-label uppercase tracking-wider text-light-on-surface-variant/70 dark:text-dark-on-surface-variant/70 ${labelHidden}`;

  const isDriverExpanded = Boolean(expandedBranches['drivers-attendance']);
  const isLogsExpanded = Boolean(expandedBranches['logs-billing']);
  const isIntegrationsExpanded = Boolean(expandedBranches['integrations-settings']);

  const subMenuWrapClass = `pl-4 ml-5 border-l-2 border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5 mt-2 mb-2 ${labelHidden}`;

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
          isDesktopCollapsed ? 'lg:w-20' : 'lg:w-[272px]'
        } w-[272px] min-h-screen lg:h-screen shrink-0 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between transition-all duration-surface-enter ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto no-scrollbar">
          <div
            className={`flex items-center ${
              isDesktopCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-gutter-sm'
            } px-gutter-xs py-gutter-xs`}
          >
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/dashboard')}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <BrandLogo
                className={
                  isDesktopCollapsed
                    ? 'h-8 w-8 object-contain shrink-0'
                    : 'h-8 w-auto object-contain shrink-0'
                }
              />
              <span
                className={`font-headline font-bold text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface truncate ${labelHidden}`}
              >
                AarFleet
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              aria-label={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isDesktopCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Primary Navigation" className="flex flex-col gap-1">
            {/* Operations */}
            <p className={sectionLabelClass}>Operations</p>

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

            {/* 2. Active Loads & Trips (First check running loads!) */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/bookings/queue')}
              title="Active Loads & Trips"
              className={navBtnClass(
                currentView === 'bookings-trips' && bookingTab === 'next'
              )}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                route
              </span>
              <span className={`truncate ${labelHidden}`}>Active Loads &amp; Trips</span>
            </button>

            {/* 3. New Load Booking */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/bookings/new')}
              title="New Load Booking"
              className={navBtnClass(
                currentView === 'bookings-trips' && bookingTab === 'create'
              )}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                add_circle
              </span>
              <span className={`truncate ${labelHidden}`}>New Load Booking</span>
            </button>

            {/* 4. Trip & Bill Details */}
            <button
              type="button"
              onClick={() =>
                onNavigateOffice(`/office/bookings/${selectedBookingId || 'trip-1'}`)
              }
              title="Trip & Bill Details"
              className={navBtnClass(
                currentView === 'bookings-trips' && bookingTab === 'details'
              )}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                description
              </span>
              <span className={`truncate ${labelHidden}`}>Trip &amp; Bill Details</span>
            </button>

            {/* People & Fleet */}
            <p className={sectionLabelClass}>People &amp; Fleet</p>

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
                <div className={subMenuWrapClass}>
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

            {/* 6. Fleet & Vehicles */}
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

            {/* 7. Hubs & Areas */}
            <button
              type="button"
              onClick={() => onNavigateOffice('/office/hubs')}
              title="Hubs & Areas"
              className={navBtnClass(currentView === 'hubs')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                location_on
              </span>
              <span className={`truncate ${labelHidden}`}>Hubs &amp; Areas</span>
            </button>

            {/* Business & Finance */}
            <p className={sectionLabelClass}>Business &amp; Finance</p>

            {/* 8. Leads */}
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

            {/* 9. Logs & Billing (Expandable) */}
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
                <div className={subMenuWrapClass}>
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
                <div className={subMenuWrapClass}>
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
                    Profile &amp; Settings
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="px-gutter-lg py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div
            className={`flex flex-col ${
              isDesktopCollapsed ? 'lg:items-center lg:text-center' : 'items-start'
            }`}
          >
            <p
              className={`font-headline font-semibold text-title-sm text-light-on-surface dark:text-dark-on-surface leading-tight ${labelHidden}`}
            >
              AarGa Hub.
            </p>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              v0.0.1
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
