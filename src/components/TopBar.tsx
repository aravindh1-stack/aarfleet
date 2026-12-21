import React, { useEffect, useRef, useState } from 'react';
import type { AuthUser, CompanyWorkspace } from '../types/fleet';

interface TopBarProps {
  title: string;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  onOpenMobileSidebar: () => void;
  onNewBooking: () => void;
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
  onNavigateRoute,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-low/80 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-md min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            menu
          </span>
        </button>
        <h1 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md shrink-0">
        {/* Clean Company Workspace Badge (Tenant Name) */}
        <button
          type="button"
          onClick={() => onNavigateRoute('/office/settings')}
          title={`Tenant ID: ${company.company_id}`}
          className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            apartment
          </span>
          <span className="max-w-[200px] truncate">{company.name}</span>
        </button>

        {/* Primary Quick Action */}
        <button
          type="button"
          onClick={onNewBooking}
          className="hidden md:inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New Booking</span>
        </button>

        {/* Compact Rounded Profile Icon Button */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Open profile menu"
            title={`${currentUser.name} (${currentUser.role})`}
            className="w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface flex items-center justify-center transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              person
            </span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-3 w-72 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-3 flex flex-col gap-2 z-50"
            >
              <div className="px-3 py-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center gap-3">
                <span className="w-9 h-9 shrink-0 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-sm">
                  {getInitials(currentUser.name)}
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm truncate">{currentUser.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {currentUser.email}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-[10px] font-label uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {currentUser.role}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1 pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigateRoute('/office/settings');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center gap-3 transition-colors"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    account_circle
                  </span>
                  <span>View Profile &amp; Settings</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigateRoute('/office/integrations');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center gap-3 transition-colors"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    hub
                  </span>
                  <span>Integrations &amp; API</span>
                </button>
              </div>

              <div className="pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 flex items-center gap-3 transition-colors"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    logout
                  </span>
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
