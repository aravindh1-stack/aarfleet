import React, { useState } from 'react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  Driver,
  DriverTab,
  Vehicle,
} from '../../types/fleet';

interface DriversAttendanceViewProps {
  activeTab: DriverTab;
  drivers: Driver[];
  attendance: AttendanceRecord[];
  vehicles: Vehicle[];
  onNavigateOffice: (path: string) => void;
  onAddDriver: (payload: {
    name: string;
    mobile: string;
    email: string;
    licenseNumber: string;
    licenseExpiry: string;
    bankDetails: string;
    salaryType: 'monthly' | 'trip_based';
    salaryPackage: string;
    baseSalary: number;
    assignedVehicle: string;
    corridorOrHub: string;
  }) => Promise<void>;
  onResetDriverPassword: (driverId: string) => void;
  onToggleDriverAccountStatus: (driverId: string) => void;
  onUpdateAttendanceStatus: (recordId: string, status: AttendanceStatus) => void;
  onSetDriverAttendanceDate?: (
    driverId: string,
    dateIso: string,
    status: AttendanceStatus
  ) => Promise<void>;
  onEditDriver: (
    driverId: string,
    payload: {
      name: string;
      mobile: string;
      licenseNumber: string;
      licenseExpiry: string;
      salaryType: 'monthly' | 'trip_based';
      baseSalary: number;
      assignedVehicleReg: string;
    }
  ) => Promise<void>;
}

function attendanceBadgeClass(status: AttendanceStatus): string {
  switch (status) {
    case 'On Trip':
    case 'Present':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    case 'Leave':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Absent':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
}

export const DriversAttendanceView: React.FC<DriversAttendanceViewProps> = ({
  activeTab,
  drivers,
  attendance,
  vehicles,
  onNavigateOffice,
  onAddDriver,
  onResetDriverPassword,
  onToggleDriverAccountStatus,
  onUpdateAttendanceStatus,
  onSetDriverAttendanceDate,
  onEditDriver,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [heatmapMonth, setHeatmapMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [busyCellKey, setBusyCellKey] = useState<string | null>(null);

  const cycleNextStatus = (current?: AttendanceStatus): AttendanceStatus => {
    switch (current) {
      case 'Present':
        return 'On Trip';
      case 'On Trip':
        return 'Leave';
      case 'Leave':
        return 'Absent';
      default:
        return 'Present';
    }
  };

  const heatmapCellColor = (status?: AttendanceStatus): string => {
    switch (status) {
      case 'Present':
        return 'bg-emerald-500 text-white hover:bg-emerald-600';
      case 'On Trip':
        return 'bg-blue-500 text-white hover:bg-blue-600';
      case 'Leave':
        return 'bg-amber-400 text-neutral-900 hover:bg-amber-500';
      case 'Absent':
        return 'bg-rose-500 text-white hover:bg-rose-600';
      default:
        return 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50';
    }
  };

  const daysInHeatmapMonth = new Date(
    heatmapMonth.year,
    heatmapMonth.month + 1,
    0
  ).getDate();
  const heatmapMonthLabel = new Date(
    heatmapMonth.year,
    heatmapMonth.month,
    1
  ).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const todayIso = new Date().toISOString().slice(0, 10);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editLicense, setEditLicense] = useState('');
  const [editLicenseExpiry, setEditLicenseExpiry] = useState('');
  const [editSalaryType, setEditSalaryType] = useState<'monthly' | 'trip_based'>('monthly');
  const [editBaseSalary, setEditBaseSalary] = useState('');
  const [editVehicleReg, setEditVehicleReg] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const openEditModal = (drv: Driver) => {
    setEditingDriver(drv);
    setEditName(drv.name);
    setEditMobile(drv.mobile);
    setEditLicense(drv.licenseNumber);
    setEditLicenseExpiry(drv.licenseExpiry || '');
    const isTrip = (drv.salaryPackage || '').toLowerCase().includes('trip');
    setEditSalaryType(isTrip ? 'trip_based' : 'monthly');
    const numericMatch = (drv.salaryPackage || '').replace(/,/g, '').match(/\d+/);
    setEditBaseSalary(numericMatch ? numericMatch[0] : '');
    setEditVehicleReg(drv.assignedVehicle === 'Unassigned' ? '' : drv.assignedVehicle);
  };

  // Controlled form state for Add New Driver (/office/drivers/new)
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [salaryType, setSalaryType] = useState<'monthly' | 'trip_based'>('monthly');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [assignedVehicleOpt, setAssignedVehicleOpt] = useState(
    vehicles[0] ? `${vehicles[0].regNumber} — ${vehicles[0].type}` : ''
  );
  const [isSavingDriver, setIsSavingDriver] = useState(false);

  const tabClass = (active: boolean) =>
    `px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  const filteredDrivers = drivers.filter((d) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.username.toLowerCase().includes(q) ||
      d.licenseNumber.toLowerCase().includes(q) ||
      d.assignedVehicle.toLowerCase().includes(q) ||
      d.corridorOrHub.toLowerCase().includes(q)
    );
  });

  const presentCount = attendance.filter((a) => a.status === 'Present').length;
  const onTripCount = attendance.filter((a) => a.status === 'On Trip').length;
  const leaveCount = attendance.filter((a) => a.status === 'Leave').length;
  const absentCount = attendance.filter((a) => a.status === 'Absent').length;

  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !mobile.trim() || !licenseNumber.trim()) return;
    const regOnly = assignedVehicleOpt ? assignedVehicleOpt.split(' — ')[0] : '';
    const numericSalary =
      salaryType === 'monthly' ? Math.max(0, Number(monthlySalary || 0)) : 0;
    const pkgLabel =
      salaryType === 'trip_based'
        ? 'Load (Trip) Based'
        : `₹${numericSalary.toLocaleString('en-IN')}/mo`;

    setIsSavingDriver(true);
    try {
      await onAddDriver({
        name: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        licenseNumber: licenseNumber.trim(),
        licenseExpiry,
        bankDetails: bankDetails.trim(),
        salaryType,
        salaryPackage: pkgLabel,
        baseSalary: numericSalary,
        assignedVehicle: regOnly,
        corridorOrHub: '',
      });
      setFullName('');
      setMobile('');
      setEmail('');
      setLicenseNumber('');
      setLicenseExpiry('');
      setBankDetails('');
      setMonthlySalary('');
    } finally {
      setIsSavingDriver(false);
    }
  };

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'directory'}
            onClick={() => onNavigateOffice('/office/drivers')}
            className={tabClass(activeTab === 'directory')}
          >
            Driver Management
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'add'}
            onClick={() => onNavigateOffice('/office/drivers/new')}
            className={tabClass(activeTab === 'add')}
          >
            Add New Driver
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'attendance'}
            onClick={() => onNavigateOffice('/office/drivers/attendance')}
            className={tabClass(activeTab === 'attendance')}
          >
            Driver Attendance
          </button>
        </div>
        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {drivers.length} Active HMV Drivers
        </span>
      </div>

      {/* Tab 1: Driver Management (/office/drivers) */}
      {activeTab === 'directory' && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search driver, DRV username, license, or vehicle..."
              className="w-full sm:w-80 px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-body text-body-md"
            />

            <button
              type="button"
              onClick={() => onNavigateOffice('/office/drivers/new')}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
              <span>Add New Driver</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
            {filteredDrivers.map((driver) => (
              <article
                key={driver.id}
                className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-title text-title-lg truncate">
                        {driver.name}
                      </h3>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {driver.username} · {driver.licenseNumber}
                      </p>
                    </div>
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${
                        driver.accountStatus === 'Active'
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                      }`}
                    >
                      {driver.accountStatus}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assigned:{' '}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {driver.assignedVehicle}
                    </strong>{' '}
                    • {driver.corridorOrHub}
                  </p>

                  <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{driver.mobile}</span>
                    <span
                      className={
                        driver.complianceStatus === 'HMV Valid'
                          ? 'text-light-success dark:text-dark-success font-label'
                          : 'text-light-warning dark:text-dark-warning font-label'
                      }
                    >
                      {driver.complianceStatus === 'HMV Valid'
                        ? 'HMV Valid'
                        : `License ${driver.daysToExpiry ?? 9}d`}
                    </span>
                  </div>
                </div>

                <div className="pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => openEditModal(driver)}
                      className="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm hover:opacity-90 whitespace-nowrap"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onResetDriverPassword(driver.id)}
                      className="px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
                    >
                      Reset Password
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDriverAccountStatus(driver.id)}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm whitespace-nowrap ${
                      driver.accountStatus === 'Active'
                        ? 'text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40'
                        : 'text-light-success dark:text-dark-success hover:bg-light-success-container/50 dark:hover:bg-dark-success-container/40'
                    }`}
                  >
                    {driver.accountStatus === 'Active'
                      ? 'Suspend Login'
                      : 'Activate Login'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Add New Driver (/office/drivers/new) */}
      {activeTab === 'add' && (
        <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
          <article className="xl:col-span-8 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <div className="mb-gutter-lg">
            <h2 className="font-headline text-headline-sm">
              Onboard New Driver &amp; Issue Portal Login
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Saving automatically generates a unique driver username (e.g. DRV-TN34-004) and temporary 8-character password.
            </p>
          </div>
          <form
            onSubmit={handleSaveDriver}
            className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg"
          >
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Driver Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                HMV License Number
              </label>
              <input
                type="text"
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                License Expiry Date
              </label>
              <input
                type="date"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Salary Mode
              </label>
              <select
                value={salaryType}
                onChange={(e) =>
                  setSalaryType(e.target.value as 'monthly' | 'trip_based')
                }
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              >
                <option value="monthly">Monthly Salary</option>
                <option value="trip_based">Load (Trip) Based</option>
              </select>
            </div>
            {salaryType === 'monthly' && (
              <div>
                <label className="block font-label text-label-md mb-gutter-xs">
                  Monthly Base Salary (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="e.g. 24000"
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
                />
              </div>
            )}
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-gutter-xs">
                Bank Account &amp; IFSC
              </label>
              <input
                type="text"
                value={bankDetails}
                onChange={(e) => setBankDetails(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-gutter-xs">
                Assign Vehicle
              </label>
              <select
                value={assignedVehicleOpt}
                onChange={(e) => setAssignedVehicleOpt(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              >
                <option value="">Unassigned (Assign later)</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={`${v.regNumber} — ${v.type}`}>
                    {v.regNumber} — {v.type}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex justify-end pt-gutter-sm">
              <button
                type="submit"
                disabled={isSavingDriver}
                className="px-gutter-xl py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                {isSavingDriver
                  ? 'Saving Driver & Generating Credentials...'
                  : 'Save Driver & Generate Credentials'}
              </button>
            </div>
          </form>
        </article>

          <aside className="xl:col-span-4 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  badge
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md">Auto-Credential Issuance</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Instant Driver Portal login
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <p>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  1. Unique Username:
                </strong>{' '}
                Auto-generated from vehicle RTO code (e.g.{' '}
                <span className="font-mono text-mono-sm">DRV-TN34-004</span>).
              </p>
              <p>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  2. Temporary Password:
                </strong>{' '}
                8-character password shown once for Copy or WhatsApp Share.
              </p>
              <p>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  3. Scoped Access:
                </strong>{' '}
                Driver can only view assigned trips, punch attendance, and log odometer/fuel.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 3: Driver Attendance (/office/drivers/attendance) */}
      {activeTab === 'attendance' && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Present
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-gutter-xs">
                {presentCount}
              </p>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                On Trip
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-gutter-xs">
                {onTripCount}
              </p>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                On Leave
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-gutter-xs">
                {leaveCount}
              </p>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Absent
              </p>
              <p className="font-headline text-headline-lg tabular-nums mt-gutter-xs">
                {absentCount}
              </p>
            </article>
          </div>

          {/* Interactive Monthly Attendance Heatmap */}
          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-sm">
                  Monthly Attendance Heatmap
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Click any day cell to mark or cycle status (Present → On Trip → Leave → Absent).
                </p>
              </div>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setHeatmapMonth((prev) =>
                      prev.month === 0
                        ? { year: prev.year - 1, month: 11 }
                        : { year: prev.year, month: prev.month - 1 }
                    )
                  }
                  className="px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                >
                  ←
                </button>
                <span className="font-title text-title-sm min-w-[140px] text-center">
                  {heatmapMonthLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setHeatmapMonth((prev) =>
                      prev.month === 11
                        ? { year: prev.year + 1, month: 0 }
                        : { year: prev.year, month: prev.month + 1 }
                    )
                  }
                  className="px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                >
                  →
                </button>
              </div>
            </header>

            <div className="flex flex-wrap items-center gap-3 text-[12px] font-label">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block" /> Present
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-blue-500 inline-block" /> On Trip
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-amber-400 inline-block" /> Leave
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" /> Absent
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-light-surface-container-high dark:bg-dark-surface-container-high inline-block" /> Unmarked
              </span>
            </div>

            {drivers.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Add drivers to start tracking their monthly attendance heatmap.
              </p>
            ) : (
              <div className="overflow-x-auto no-scrollbar pb-1">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-light-surface-container-lowest dark:bg-dark-surface-container pr-3 pb-2 font-label text-label-sm min-w-[160px]">
                        Driver
                      </th>
                      {Array.from({ length: daysInHeatmapMonth }, (_, i) => i + 1).map(
                        (day) => {
                          const dateIso = `${heatmapMonth.year}-${pad2(
                            heatmapMonth.month + 1
                          )}-${pad2(day)}`;
                          const isToday = dateIso === todayIso;
                          return (
                            <th
                              key={day}
                              className={`pb-2 px-0.5 text-center font-mono text-[10px] ${
                                isToday
                                  ? 'text-light-primary dark:text-dark-primary font-bold'
                                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              }`}
                            >
                              {day}
                            </th>
                          );
                        }
                      )}
                      <th className="pl-3 pb-2 font-label text-label-sm text-right whitespace-nowrap">
                        P / T / L / A
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                    {drivers.map((drv) => {
                      let pCount = 0;
                      let tCount = 0;
                      let lCount = 0;
                      let aCount = 0;
                      return (
                        <tr key={drv.id}>
                          <td className="sticky left-0 bg-light-surface-container-lowest dark:bg-dark-surface-container pr-3 py-2">
                            <p className="font-title text-title-sm leading-tight truncate max-w-[160px]">
                              {drv.name}
                            </p>
                            <p className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {drv.username}
                            </p>
                          </td>
                          {Array.from(
                            { length: daysInHeatmapMonth },
                            (_, i) => i + 1
                          ).map((day) => {
                            const dateIso = `${heatmapMonth.year}-${pad2(
                              heatmapMonth.month + 1
                            )}-${pad2(day)}`;
                            const rec = attendance.find(
                              (a) => a.driverId === drv.id && a.date === dateIso
                            );
                            if (rec?.status === 'Present') pCount += 1;
                            else if (rec?.status === 'On Trip') tCount += 1;
                            else if (rec?.status === 'Leave') lCount += 1;
                            else if (rec?.status === 'Absent') aCount += 1;

                            const cellKey = `${drv.id}-${dateIso}`;
                            const isBusy = busyCellKey === cellKey;
                            return (
                              <td key={day} className="px-0.5 py-2 text-center">
                                <button
                                  type="button"
                                  disabled={isBusy || !onSetDriverAttendanceDate}
                                  title={`${drv.name} · ${dateIso}: ${
                                    rec
                                      ? `${rec.status} (In: ${rec.checkIn}, Out: ${rec.checkOut})`
                                      : 'Unmarked (click to mark Present)'
                                  }`}
                                  onClick={async () => {
                                    if (!onSetDriverAttendanceDate) return;
                                    const nextStatus = cycleNextStatus(rec?.status);
                                    setBusyCellKey(cellKey);
                                    try {
                                      await onSetDriverAttendanceDate(
                                        drv.id,
                                        dateIso,
                                        nextStatus
                                      );
                                    } finally {
                                      setBusyCellKey(null);
                                    }
                                  }}
                                  className={`w-6 h-6 rounded-xs text-[10px] font-bold transition-transform hover:scale-110 disabled:opacity-50 ${heatmapCellColor(
                                    rec?.status
                                  )} ${dateIso === todayIso ? 'ring-2 ring-light-primary dark:ring-dark-primary ring-offset-1' : ''}`}
                                >
                                  {rec ? rec.status[0] : ''}
                                </button>
                              </td>
                            );
                          })}
                          <td className="pl-3 py-2 text-right font-mono text-[11px] whitespace-nowrap tabular-nums">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {pCount}
                            </span>{' '}
                            /{' '}
                            <span className="text-blue-600 dark:text-blue-400">
                              {tCount}
                            </span>{' '}
                            /{' '}
                            <span className="text-amber-600 dark:text-amber-400">
                              {lCount}
                            </span>{' '}
                            /{' '}
                            <span className="text-rose-600 dark:text-rose-400">
                              {aCount}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          <article className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-lg">
              <h2 className="font-headline text-headline-sm">
                Daily Check-In / Out &amp; Shift Logs
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Shift A: 06:00 – 18:00 IST (Synced with Driver Portal)
              </span>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Driver
                    </th>
                    <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Check-In
                    </th>
                    <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Check-Out
                    </th>
                    <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Shift
                    </th>
                    <th className="pb-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {attendance.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-gutter-md font-title text-title-sm pr-gutter-md">
                        {rec.driverName}
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {rec.checkIn}
                      </td>
                      <td className="py-gutter-md tabular-nums whitespace-nowrap pr-gutter-md">
                        {rec.checkOut}
                      </td>
                      <td className="py-gutter-md font-body text-body-sm pr-gutter-md">
                        {rec.shift}
                      </td>
                      <td className="py-gutter-md text-right">
                        <select
                          aria-label={`Attendance status for ${rec.driverName}`}
                          value={rec.status}
                          onChange={(e) =>
                            onUpdateAttendanceStatus(
                              rec.id,
                              e.target.value as AttendanceStatus
                            )
                          }
                          className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm border-0 cursor-pointer ${attendanceBadgeClass(
                            rec.status
                          )}`}
                        >
                          <option value="On Trip">On Trip</option>
                          <option value="Present">Present</option>
                          <option value="Leave">Leave</option>
                          <option value="Absent">Absent</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* Edit Driver Modal */}
      {editingDriver && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-gutter-md"
        >
          <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {editingDriver.username}
                </p>
                <h3 className="font-headline text-headline-sm">Edit Driver</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingDriver(null)}
                aria-label="Close edit modal"
                className="p-1 rounded-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSavingEdit(true);
                try {
                  await onEditDriver(editingDriver.id, {
                    name: editName.trim(),
                    mobile: editMobile.trim(),
                    licenseNumber: editLicense.trim(),
                    licenseExpiry: editLicenseExpiry,
                    salaryType: editSalaryType,
                    baseSalary:
                      editSalaryType === 'monthly'
                        ? Math.max(0, Number(editBaseSalary || 0))
                        : 0,
                    assignedVehicleReg: editVehicleReg,
                  });
                  setEditingDriver(null);
                } finally {
                  setIsSavingEdit(false);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
            >
              <div>
                <label className="block font-label text-label-sm mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">HMV License #</label>
                <input
                  type="text"
                  required
                  value={editLicense}
                  onChange={(e) => setEditLicense(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">License Expiry</label>
                <input
                  type="date"
                  value={editLicenseExpiry}
                  onChange={(e) => setEditLicenseExpiry(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">Salary Mode</label>
                <select
                  value={editSalaryType}
                  onChange={(e) =>
                    setEditSalaryType(e.target.value as 'monthly' | 'trip_based')
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                >
                  <option value="monthly">Monthly Salary</option>
                  <option value="trip_based">Load (Trip) Based</option>
                </select>
              </div>
              {editSalaryType === 'monthly' && (
                <div>
                  <label className="block font-label text-label-sm mb-1">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editBaseSalary}
                    onChange={(e) => setEditBaseSalary(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm tabular-nums"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block font-label text-label-sm mb-1">
                  Assigned Vehicle
                </label>
                <select
                  value={editVehicleReg}
                  onChange={(e) => setEditVehicleReg(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 font-body text-body-sm"
                >
                  <option value="">Unassigned</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.regNumber}>
                      {v.regNumber} — {v.type}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-gutter-sm pt-2">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => setEditingDriver(null)}
                  className="px-gutter-lg py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-gutter-lg py-gutter-xs rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-60"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
