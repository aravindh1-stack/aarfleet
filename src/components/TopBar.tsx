import React from 'react';
import type { AppMode } from '../types/fleet';

interface TopBarProps {
  title: string;
  appMode: AppMode;
  isDark: boolean;
  onOpenMobileSidebar: () => void;
  onSetAppMode: (mode: AppMode) => void;
  onToggleTheme: () => void;
  onNewBooking: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  appMode,
  isDark,
  onOpenMobileSidebar,
  onSetAppMode,
  onToggleTheme,
  onNewBooking,
}) => {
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
        <span className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm whitespace-nowrap shrink-0">
          Demo Data
        </span>
      </div>

      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md shrink-0">
        <div
          className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
          aria-label="Workspace Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={appMode === 'office'}
            onClick={() => onSetAppMode('office')}
            className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
              appMode === 'office'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Office View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={appMode === 'driver'}
            onClick={() => onSetAppMode('driver')}
            className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
              appMode === 'driver'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Driver View
          </button>
        </div>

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
      </div>
    </header>
  );
};
