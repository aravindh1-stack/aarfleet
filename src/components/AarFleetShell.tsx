import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Box,
  LayoutGrid,
  LogOut,
  Plug,
  Plus,
  Search,
  Settings,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AuthUser,
  CompanyWorkspace,
  OfficeViewId,
} from '../types/fleet';

interface AarFleetShellProps {
  currentView: OfficeViewId;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  unreadAlertsCount: number;
  onNavigateOffice: (path: string) => void;
  onNewBooking: () => void;
  onOpenSearch?: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AarFleetBrandMark: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    viewBox="0 0 36 36"
    width={size}
    height={size}
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    <rect width="36" height="36" rx="11" fill="#181A1A" />
    <path
      d="M9 25 L15 12 L20 20 L27 10"
      fill="none"
      stroke="#A1E688"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9" cy="25" r="2.5" fill="#FFC46D" />
    <circle cx="27" cy="10" r="2.5" fill="#AF6EFF" />
  </svg>
);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRoleLabel(role: AuthUser['role']): string {
  if (role === 'admin' || role === 'platform_admin') return 'Owner';
  if (role === 'dispatcher') return 'Dispatcher';
  if (role === 'accountant') return 'Accountant';
  return 'Driver';
}

interface NavEntry {
  id: 'dashboard' | 'bookings' | 'fleet' | 'drivers' | 'billing' | 'reports';
  label: string;
  path: string;
  icon: React.ReactNode;
  isActive: (view: OfficeViewId) => boolean;
  allowedRoles: AuthUser['role'][];
}

const NAV_ENTRIES: NavEntry[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/office/dashboard',
    icon: <LayoutGrid size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'office-dashboard',
    allowedRoles: ['admin', 'platform_admin', 'dispatcher', 'accountant'],
  },
  {
    id: 'bookings',
    label: 'Bookings',
    path: '/office/bookings/queue',
    icon: <Box size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'bookings-trips' || v === 'leads',
    allowedRoles: ['admin', 'platform_admin', 'dispatcher'],
  },
  {
    id: 'fleet',
    label: 'Fleet',
    path: '/office/fleet',
    icon: <Truck size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'fleet-management' || v === 'hubs',
    allowedRoles: ['admin', 'platform_admin', 'dispatcher'],
  },
  {
    id: 'drivers',
    label: 'Drivers',
    path: '/office/drivers',
    icon: <Users size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'drivers-attendance',
    allowedRoles: ['admin', 'platform_admin', 'dispatcher'],
  },
  {
    id: 'billing',
    label: 'Billing',
    path: '/office/billing',
    icon: <Wallet size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'logs-billing',
    allowedRoles: ['admin', 'platform_admin', 'accountant'],
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/office/reports',
    icon: <BarChart3 size={18} strokeWidth={1.8} aria-hidden="true" />,
    isActive: (v) => v === 'reports-analytics',
    allowedRoles: ['admin', 'platform_admin', 'accountant'],
  },
];

export const AarFleetShell: React.FC<AarFleetShellProps> = ({
  currentView,
  company,
  currentUser,
  unreadAlertsCount,
  onNavigateOffice,
  onNewBooking,
  onOpenSearch,
  onLogout,
  children,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visibleNav = NAV_ENTRIES.filter((entry) =>
    entry.allowedRoles.includes(currentUser.role)
  );
  const canCreateBooking =
    currentUser.role === 'admin' ||
    currentUser.role === 'platform_admin' ||
    currentUser.role === 'dispatcher';
  const canSettings =
    currentUser.role === 'admin' || currentUser.role === 'platform_admin';

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && onOpenSearch) {
        e.preventDefault();
        onOpenSearch();
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [onOpenSearch]);

  return (
    <div className="af-stage-pad">
      <div className="af-app">
        <header className="af-top">
          <button
            type="button"
            className="af-brand"
            onClick={() => onNavigateOffice('/office/dashboard')}
            aria-label="AarFleet home"
          >
            <AarFleetBrandMark size={34} />
            <span>AarFleet</span>
          </button>

          <nav className="af-navbar" aria-label="Main">
            {visibleNav.map((item) => {
              const active = item.isActive(currentView);
              return (
                <button
                  key={item.id}
                  type="button"
                  className="af-navpill"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigateOffice(item.path)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="af-actions">
            {canCreateBooking && (
              <button
                type="button"
                className="af-btn af-btn-dark af-btn-new"
                onClick={onNewBooking}
                aria-label="New booking"
              >
                <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>New booking</span>
              </button>
            )}

            {onOpenSearch && (
              <button
                type="button"
                className="af-iconbtn"
                onClick={onOpenSearch}
                aria-label="Search vehicle, party, LR, or driver"
                title="Search (Ctrl+K)"
              >
                <Search size={18} strokeWidth={1.9} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              className="af-iconbtn"
              onClick={() => onNavigateOffice('/office/dashboard')}
              aria-label={`Notifications, ${unreadAlertsCount} unread`}
              title={
                unreadAlertsCount > 0
                  ? `${unreadAlertsCount} items need attention`
                  : 'No unread alerts'
              }
            >
              <Bell size={18} strokeWidth={1.9} aria-hidden="true" />
              {unreadAlertsCount > 0 && <i className="af-dot" />}
            </button>

            <div ref={menuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="af-me"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
              >
                <div className="af-avatar" aria-hidden="true">
                  {getInitials(currentUser.name)}
                </div>
                <div>
                  <b>{currentUser.name}</b>
                  <span>
                    {getRoleLabel(currentUser.role)}
                    {company.hub_city ? ` · ${company.hub_city}` : ''}
                  </span>
                </div>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 10px)',
                    width: 248,
                    background: '#fff',
                    borderRadius: 18,
                    border: '1px solid var(--line)',
                    boxShadow: '0 20px 50px -18px rgba(24,26,26,.35)',
                    padding: 8,
                    zIndex: 60,
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: '#F3F4F6',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {currentUser.name}
                    </div>
                    <div className="af-small af-muted" style={{ wordBreak: 'break-all' }}>
                      {currentUser.email}
                    </div>
                  </div>
                  {canSettings && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        className="af-navpill"
                        style={{ justifyContent: 'flex-start', minHeight: 40 }}
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigateOffice('/office/settings');
                        }}
                      >
                        <Settings size={16} aria-hidden="true" />
                        <span>Profile &amp; Settings</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="af-navpill"
                        style={{ justifyContent: 'flex-start', minHeight: 40 }}
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigateOffice('/office/integrations');
                        }}
                      >
                        <Plug size={16} aria-hidden="true" />
                        <span>Integrations</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className="af-navpill"
                    style={{
                      justifyContent: 'flex-start',
                      minHeight: 40,
                      color: 'var(--red-ink)',
                    }}
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="af-inner" style={{ minWidth: 0 }}>{children}</main>

        <footer className="af-foot" style={{ width: '100%', maxWidth: 1600, marginLeft: 'auto', marginRight: 'auto' }}>
          <span>
            {company.name}
            {company.hub_city ? ` · ${company.hub_city}` : ''}
          </span>
          <span>AarFleet by AarGa Hub</span>
        </footer>
      </div>
    </div>
  );
};
