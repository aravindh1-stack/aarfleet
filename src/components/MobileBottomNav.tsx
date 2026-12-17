import React from 'react';
import type { ViewId } from '../types/fleet';

interface MobileBottomNavProps {
  currentView: ViewId;
  onSwitchView: (view: ViewId, subTab?: string) => void;
  onOpenSidebar: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onSwitchView,
  onOpenSidebar,
}) => {
  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center py-gutter-xs rounded-md font-label text-label-sm ${
      active
        ? 'text-light-on-surface dark:text-dark-on-surface'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
    }`;

  return (
    <nav
      aria-label="Mobile Office Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs grid grid-cols-5 gap-gutter-xs"
    >
      <button
        type="button"
        onClick={() => onSwitchView('office-dashboard')}
        className={itemClass(currentView === 'office-dashboard')}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          dashboard
        </span>
        <span>Home</span>
      </button>
      <button
        type="button"
        onClick={() => onSwitchView('bookings-trips', 'create')}
        className={itemClass(currentView === 'bookings-trips')}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          add_road
        </span>
        <span>Bookings</span>
      </button>
      <button
        type="button"
        onClick={() => onSwitchView('fleet-management')}
        className={itemClass(currentView === 'fleet-management')}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          local_shipping
        </span>
        <span>Fleet</span>
      </button>
      <button
        type="button"
        onClick={() => onSwitchView('logs-billing', 'billing')}
        className={itemClass(currentView === 'logs-billing')}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          request_quote
        </span>
        <span>Billing</span>
      </button>
      <button
        type="button"
        onClick={onOpenSidebar}
        className={itemClass(false)}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          menu
        </span>
        <span>More</span>
      </button>
    </nav>
  );
};
