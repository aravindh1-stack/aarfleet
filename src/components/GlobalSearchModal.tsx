import React, { useMemo, useState } from 'react';
import {
  FileText,
  Receipt,
  Search,
  Target,
  Truck,
  User,
} from 'lucide-react';
import type { FleetAppState, UserRole } from '../types/fleet';
import { canAccessNavGroup } from './officeNavConfig';
import { Badge, EmptyState, Input, Modal, getStatusBadgeVariant } from './ui';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  state: FleetAppState;
  role: UserRole;
  onNavigateOffice: (path: string) => void;
  onSelectVehicle: (vehicleId: string) => void;
  onSelectInvoice: (invoiceId: string) => void;
}

interface SearchResultItem {
  id: string;
  category: 'Vehicle' | 'LR / Booking' | 'Party' | 'Driver' | 'Invoice';
  title: string;
  subtitle: string;
  status?: string;
  onSelect: () => void;
}

const CATEGORY_ICON: Record<SearchResultItem['category'], React.ReactNode> = {
  Vehicle: <Truck className="h-4 w-4 text-primary-600 dark:text-primary-400" />,
  'LR / Booking': (
    <FileText className="h-4 w-4 text-info dark:text-sky-400" />
  ),
  Party: <Target className="h-4 w-4 text-warning dark:text-amber-400" />,
  Driver: <User className="h-4 w-4 text-neutral-600 dark:text-neutral-300" />,
  Invoice: <Receipt className="h-4 w-4 text-success dark:text-emerald-400" />,
};

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  state,
  role,
  onNavigateOffice,
  onSelectVehicle,
  onSelectInvoice,
}) => {
  const [query, setQuery] = useState('');

  const canOps = canAccessNavGroup(role, 'operations');
  const canFleet = canAccessNavGroup(role, 'fleet');
  const canMoney = canAccessNavGroup(role, 'money');

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    if (canFleet) {
      for (const v of state.vehicles) {
        const hay = `${v.regNumber} ${v.type} ${v.assignedDriver}`.toLowerCase();
        if (!q || hay.includes(q)) {
          list.push({
            id: `veh-${v.id}`,
            category: 'Vehicle',
            title: v.regNumber,
            subtitle: `${v.type} · Driver: ${v.assignedDriver}`,
            status: v.status,
            onSelect: () => {
              onClose();
              onSelectVehicle(v.id);
            },
          });
        }
      }

      for (const d of state.drivers) {
        const hay = `${d.name} ${d.mobile} ${d.assignedVehicle} ${d.username}`.toLowerCase();
        if (!q || hay.includes(q)) {
          list.push({
            id: `drv-${d.id}`,
            category: 'Driver',
            title: d.name,
            subtitle: `${d.mobile} · ${d.assignedVehicle}`,
            status: d.accountStatus,
            onSelect: () => {
              onClose();
              onNavigateOffice('/office/drivers');
            },
          });
        }
      }
    }

    if (canOps) {
      for (const t of state.trips) {
        const hay = `${t.bookingCode} ${t.vehicleReg} ${t.consignee} ${t.driverName} ${t.origin} ${t.destination}`.toLowerCase();
        if (!q || hay.includes(q)) {
          list.push({
            id: `trip-${t.id}`,
            category:
              q && t.consignee.toLowerCase().includes(q) && !t.bookingCode.toLowerCase().includes(q)
                ? 'Party'
                : 'LR / Booking',
            title: `${t.bookingCode} · ${t.consignee}`,
            subtitle: `${t.vehicleReg} · ${t.origin} → ${t.destination} · ${t.driverName}`,
            status: t.status,
            onSelect: () => {
              onClose();
              onNavigateOffice(`/office/bookings/${t.id}`);
            },
          });
        }
      }

      for (const l of state.leads) {
        const hay = `${l.company} ${l.contactPerson} ${l.phone} ${l.route}`.toLowerCase();
        if (!q || hay.includes(q)) {
          list.push({
            id: `lead-${l.id}`,
            category: 'Party',
            title: l.company,
            subtitle: `${l.contactPerson} · ${l.route}`,
            status: l.stage,
            onSelect: () => {
              onClose();
              onNavigateOffice('/office/leads');
            },
          });
        }
      }
    }

    if (canMoney) {
      for (const inv of state.invoices) {
        const hay = `${inv.invoiceNumber} ${inv.customer} ${inv.gstin}`.toLowerCase();
        if (!q || hay.includes(q)) {
          list.push({
            id: `inv-${inv.id}`,
            category: 'Invoice',
            title: `#${inv.invoiceNumber} · ${inv.customer}`,
            subtitle: `${inv.gstin} · Issued ${inv.issuedDate}`,
            status: inv.status,
            onSelect: () => {
              onClose();
              onSelectInvoice(inv.id);
            },
          });
        }
      }
    }

    return q ? list.slice(0, 20) : list.slice(0, 8);
  }, [
    query,
    state.vehicles,
    state.drivers,
    state.trips,
    state.leads,
    state.invoices,
    canFleet,
    canOps,
    canMoney,
    onClose,
    onNavigateOffice,
    onSelectVehicle,
    onSelectInvoice,
  ]);

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title="Global Search"
      description="Search vehicle numbers, parties, LR / booking codes, invoices, or drivers."
    >
      <div className="space-y-4">
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type vehicle no., party name, LR #, or driver..."
          leftIcon={<Search className="h-4 w-4" />}
          aria-label="Search fleet records"
        />

        {results.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No matching records"
            description={`Nothing matched "${query}". Try a vehicle plate, party name, LR number, or driver.`}
          />
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-ds border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={item.onSelect}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-ds bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                      aria-hidden="true"
                    >
                      {CATEGORY_ICON[item.category]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.status && (
                      <Badge
                        variant={getStatusBadgeVariant(item.status)}
                        size="sm"
                        dot
                        className="hidden sm:inline-flex"
                      >
                        {item.status}
                      </Badge>
                    )}
                    <Badge variant="neutral" size="sm">
                      {item.category}
                    </Badge>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};
