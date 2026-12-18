import React, { useEffect, useRef, useState } from 'react';
import type { AuthUser, CompanyWorkspace } from '../types/fleet';

interface TopBarProps {
  title: string;
  company: CompanyWorkspace;
  currentUser: AuthUser;
  isDark: boolean;
  onOpenMobileSidebar: () => void;
  onToggleTheme: () => void;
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
  isDark,
  onOpenMobileSidebar,
  onToggleTheme,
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
          className="lg:hidden p-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface shrink-0"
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

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle light or dark theme"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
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

        {/* User Profile Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-gutter-sm pl-gutter-xs pr-gutter-sm py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-sm">
              {getInitials(currentUser.name)}
            </span>
            <span className="hidden xl:block text-left">
              <span className="block font-title text-title-sm leading-none">
                {currentUser.name}
              </span>
              <span className="block font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                {currentUser.role}
              </span>
            </span>
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              expand_more
            </span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-gutter-xs w-60 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-sm flex flex-col gap-gutter-xs z-50"
            >
              <div className="px-gutter-sm py-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                <p className="font-title text-title-sm truncate">{currentUser.name}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {currentUser.email} · {currentUser.role.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigateRoute('/office/settings');
                }}
                className="w-full text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  settings
                </span>
                <span>Company Settings</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigateRoute('/');
                }}
                className="w-full text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  home
                </span>
                <span>AarFleet Home</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
                className="w-full text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  logout
                </span>
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
