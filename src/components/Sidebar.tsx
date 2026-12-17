import React from 'react';
import type { BookingTab, DriverTab, LogsTab, ViewId } from '../types/fleet';

interface SidebarProps {
  currentView: ViewId;
  bookingTab: BookingTab;
  driverTab: DriverTab;
  logsTab: LogsTab;
  isDesktopCollapsed: boolean;
  isMobileOpen: boolean;
  expandedBranches: Record<string, boolean>;
  onToggleDesktopCollapse: () => void;
  onCloseMobile: () => void;
  onSwitchView: (view: ViewId, subTab?: string) => void;
  onToggleBranch: (branchId: ViewId, defaultSubTab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  bookingTab,
  driverTab,
  logsTab,
  isDesktopCollapsed,
  isMobileOpen,
  expandedBranches,
  onToggleDesktopCollapse,
  onCloseMobile,
  onSwitchView,
  onToggleBranch,
}) => {
  const collapsedBtnClass = isDesktopCollapsed ? 'lg:justify-center lg:px-0 lg:gap-0' : '';

  const navBtnClass = (active: boolean) =>
    `w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${collapsedBtnClass} ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
    }`;

  const branchBtnClass = (active: boolean) =>
    `w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${collapsedBtnClass} ${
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
        <div className="p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto overflow-x-hidden">
          <div
            className={`flex items-center justify-between py-gutter-xs gap-gutter-sm ${
              isDesktopCollapsed ? 'lg:flex-col lg:items-center lg:px-0' : 'px-gutter-sm'
            }`}
          >
            <div className="flex items-center gap-gutter-md min-w-0">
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
            </div>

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
            <button
              type="button"
              onClick={() => onSwitchView('office-dashboard')}
              title="Office Dashboard"
              className={navBtnClass(currentView === 'office-dashboard')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                dashboard
              </span>
              <span className={`truncate ${labelHidden}`}>Office Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchView('leads')}
              title="Leads"
              className={navBtnClass(currentView === 'leads')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                leaderboard
              </span>
              <span className={`truncate ${labelHidden}`}>Leads</span>
            </button>

            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('bookings-trips', 'create')}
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
                  {expandedBranches['bookings-trips'] ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {expandedBranches['bookings-trips'] && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onSwitchView('bookings-trips', 'create')}
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'create'
                    )}
                  >
                    Booking Engine
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('bookings-trips', 'next')}
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'next'
                    )}
                  >
                    Next Booking &amp; Dest.
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('bookings-trips', 'details')}
                    className={subBtnClass(
                      currentView === 'bookings-trips' && bookingTab === 'details'
                    )}
                  >
                    Booking &amp; Bill Details
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSwitchView('fleet-management')}
              title="Fleet & Vehicles"
              className={navBtnClass(currentView === 'fleet-management')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                local_shipping
              </span>
              <span className={`truncate ${labelHidden}`}>Fleet &amp; Vehicles</span>
            </button>

            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('drivers-attendance', 'directory')}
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
                  {expandedBranches['drivers-attendance'] ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {expandedBranches['drivers-attendance'] && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onSwitchView('drivers-attendance', 'directory')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'directory'
                    )}
                  >
                    Driver Management
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('drivers-attendance', 'add')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'add'
                    )}
                  >
                    Add New Driver
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('drivers-attendance', 'attendance')}
                    className={subBtnClass(
                      currentView === 'drivers-attendance' && driverTab === 'attendance'
                    )}
                  >
                    Driver Attendance
                  </button>
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => onToggleBranch('logs-billing', 'duty')}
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
                  {expandedBranches['logs-billing'] ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
              {expandedBranches['logs-billing'] && (
                <div
                  className={`pl-gutter-md ml-gutter-lg border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs mt-gutter-xs ${labelHidden}`}
                >
                  <button
                    type="button"
                    onClick={() => onSwitchView('logs-billing', 'duty')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'duty'
                    )}
                  >
                    Duty &amp; Odometer
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('logs-billing', 'fuel')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'fuel'
                    )}
                  >
                    Fuel &amp; Mileage
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('logs-billing', 'billing')}
                    className={subBtnClass(
                      currentView === 'logs-billing' && logsTab === 'billing'
                    )}
                  >
                    Billing &amp; Invoices
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSwitchView('reports-analytics')}
              title="Reports & Analytics"
              className={navBtnClass(currentView === 'reports-analytics')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                analytics
              </span>
              <span className={`truncate ${labelHidden}`}>Reports &amp; Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchView('integrations')}
              title="Integrations"
              className={navBtnClass(currentView === 'integrations')}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                hub
              </span>
              <span className={`truncate ${labelHidden}`}>Integrations</span>
            </button>
          </nav>
        </div>

        <div className="p-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div
            className={`rounded-md bg-light-surface-container/80 dark:bg-dark-surface-container/80 p-gutter-sm flex items-center gap-gutter-md ${
              isDesktopCollapsed ? 'lg:justify-center lg:p-gutter-xs lg:gap-0' : ''
            }`}
          >
            <div className="w-8 h-8 shrink-0 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
              KA
            </div>
            <div className={`min-w-0 ${labelHidden}`}>
              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                Karthik Arumugam
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Chennai Central Hub
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
