import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Fuel,
  Gauge,
  LogOut,
  Menu,
  Plug,
  Plus,
  Receipt,
  Route,
  Search,
  Settings,
  Target,
  Truck,
  User,
  UserPlus,
} from 'lucide-react';
import type { AuthUser, BottomSheetState, CompanyWorkspace } from '../types/fleet';
import { canAccessNavGroup } from './officeNavConfig';
import { Badge, Button } from './ui';

interface TopBarProps {
  title: string;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  onOpenMobileSidebar: () => void;
  onNewBooking: () => void;
  onOpenSearch?: () => void;
  onOpenSheet?: (sheet: BottomSheetState) => void;
  onNavigateRoute: (path: string) => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  company,
  currentUser,
  onOpenMobileSidebar,
  onNewBooking,
  onOpenSearch,
  onOpenSheet,
  onNavigateRoute,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const newMenuRef = useRef<HTMLDivElement | null>(null);

  const canOps = canAccessNavGroup(currentUser.role, 'operations');
  const canFleet = canAccessNavGroup(currentUser.role, 'fleet');
  const canMoney = canAccessNavGroup(currentUser.role, 'money');
  const canSettings = canAccessNavGroup(currentUser.role, 'insights-settings');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setNewMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (onOpenSearch) {
          e.preventDefault();
          onOpenSearch();
        }
      }
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setNewMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onOpenSearch]);

  const quickActions = [
    canOps && {
      id: 'booking',
      label: 'New Load Booking',
      icon: <Route className="h-4 w-4 text-primary-600 dark:text-primary-400" />,
      onClick: onNewBooking,
    },
    canOps &&
      onOpenSheet && {
        id: 'lead',
        label: 'Add New Lead',
        icon: <Target className="h-4 w-4 text-warning dark:text-amber-400" />,
        onClick: () => onOpenSheet({ type: 'add-lead' }),
      },
    canFleet &&
      onOpenSheet && {
        id: 'vehicle',
        label: 'Register Vehicle',
        icon: <Truck className="h-4 w-4 text-info dark:text-sky-400" />,
        onClick: () => onOpenSheet({ type: 'add-vehicle' }),
      },
    canFleet && {
      id: 'driver',
      label: 'Add New Driver',
      icon: <UserPlus className="h-4 w-4 text-neutral-600 dark:text-neutral-300" />,
      onClick: () => onNavigateRoute('/office/drivers/new'),
    },
    canFleet &&
      onOpenSheet && {
        id: 'fuel',
        label: 'Log Diesel Fill',
        icon: <Fuel className="h-4 w-4 text-warning dark:text-amber-400" />,
        onClick: () => onOpenSheet({ type: 'fuel-entry' }),
      },
    canFleet &&
      onOpenSheet && {
        id: 'odometer',
        label: 'Update Odometer',
        icon: <Gauge className="h-4 w-4 text-neutral-600 dark:text-neutral-300" />,
        onClick: () => onOpenSheet({ type: 'odometer-update' }),
      },
    canMoney && {
      id: 'billing',
      label: 'Billing & Invoices',
      icon: <Receipt className="h-4 w-4 text-success dark:text-emerald-400" />,
      onClick: () => onNavigateRoute('/office/billing'),
    },
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }>;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 lg:px-6 flex items-center justify-between gap-3 font-sans">
      {/* Left: mobile menu + title */}
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="secondary"
          size="sm"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation"
          className="lg:hidden min-h-[40px] h-10 w-10 px-0 shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50 truncate">
          {title}
        </h1>
      </div>

      {/* Right: global search, workspace chip, + New, profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search trigger */}
        {onOpenSearch && (
          <>
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Open global search"
              className="hidden md:flex items-center gap-2 h-10 w-56 lg:w-64 rounded-ds border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 px-3 text-sm text-neutral-500 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate flex-1 text-left">
                Search vehicle, party, LR...
              </span>
              <kbd className="hidden lg:inline-flex items-center rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-1.5 py-0.5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                Ctrl K
              </kbd>
            </button>

            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenSearch}
              aria-label="Search vehicle, party, LR, or driver"
              className="md:hidden min-h-[40px] h-10 w-10 px-0 shrink-0"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        )}

        {/* Workspace chip */}
        {canSettings && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigateRoute('/office/settings')}
            title={`Workspace: ${company.name}`}
            leftIcon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            className="hidden xl:inline-flex min-h-[40px] max-w-[200px]"
          >
            <span className="truncate">{company.name}</span>
          </Button>
        )}

        {/* Global "+ New" button with role-based quick actions */}
        {quickActions.length > 0 && (
          <div className="relative" ref={newMenuRef}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setNewMenuOpen((prev) => !prev)}
              aria-expanded={newMenuOpen}
              aria-haspopup="menu"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              className="min-h-[40px] px-3 sm:px-4"
            >
              <span className="hidden sm:inline">New</span>
            </Button>

            {newMenuOpen && (
              <div
                role="menu"
                aria-label="Quick create actions"
                className="absolute right-0 mt-2 w-60 rounded-ds bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-soft p-1.5 flex flex-col gap-0.5 z-50"
              >
                <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Quick Create
                </p>
                {quickActions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setNewMenuOpen(false);
                      action.onClick();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-left cursor-pointer"
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile menu */}
        <div className="relative" ref={menuRef}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Open profile menu"
            title={`${currentUser.name} (${currentUser.role})`}
            className="min-h-[40px] h-10 w-10 rounded-full px-0"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </Button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-72 rounded-ds bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-soft p-3 flex flex-col gap-2 z-50"
            >
              <div className="px-3 py-2.5 rounded-ds bg-neutral-50 dark:bg-neutral-800/70 flex items-center gap-3">
                <span className="w-9 h-9 shrink-0 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold">
                  {getInitials(currentUser.name)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {currentUser.email}
                  </p>
                  <div className="mt-1">
                    <Badge variant="primary" size="sm">
                      {currentUser.role.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </div>

              {canSettings && (
                <div className="flex flex-col gap-0.5 pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateRoute('/office/settings');
                    }}
                    className="w-full text-left px-3 py-2 rounded-[8px] text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    <span>Profile &amp; Settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateRoute('/office/integrations');
                    }}
                    className="w-full text-left px-3 py-2 rounded-[8px] text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Plug className="h-4 w-4" aria-hidden="true" />
                    <span>Integrations &amp; API</span>
                  </button>
                </div>
              )}

              <div className="pt-1 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-[8px] text-sm font-medium text-error dark:text-red-400 hover:bg-error-soft/60 dark:hover:bg-red-950/40 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
