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
    salaryPackage: string;
    assignedVehicle: string;
    corridorOrHub: string;
  }) => void;
  onResetDriverPassword: (driverId: string) => void;
  onToggleDriverAccountStatus: (driverId: string) => void;
  onUpdateAttendanceStatus: (recordId: string, status: AttendanceStatus) => void;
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
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Controlled form state for Add New Driver (/office/drivers/new)
  const [fullName, setFullName] = useState('Dhanasekar N.');
  const [mobile, setMobile] = useState('+91 98401 55210');
  const [email, setEmail] = useState('dhanasekar.n@driver.aarfleet.in');
  const [licenseNumber, setLicenseNumber] = useState('TN34 20190031245');
  const [licenseExpiry, setLicenseExpiry] = useState('2029-08-14');
  const [bankDetails, setBankDetails] = useState('IOB 00420100029181 • IOBA0000042');
  const [salaryPackage, setSalaryPackage] = useState('₹24,000 + ₹600/day');
  const [assignedVehicleOpt, setAssignedVehicleOpt] = useState(
    vehicles[0]
      ? `${vehicles[0].regNumber} — ${vehicles[0].type}`
      : 'TN 34 CK 4821 — 32ft MXL Container'
  );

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

  const presentCount =
    17 + attendance.filter((a) => a.status === 'Present').length;
  const onTripCount =
    15 + attendance.filter((a) => a.status === 'On Trip').length;
  const leaveCount =
    3 + attendance.filter((a) => a.status === 'Leave').length;
  const absentCount =
    1 + attendance.filter((a) => a.status === 'Absent').length;

  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const regOnly = assignedVehicleOpt.split(' — ')[0];
    onAddDriver({
      name: fullName.trim(),
      mobile: mobile.trim(),
      email:
        email.trim() ||
        `${fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '.')}@driver.aarfleet.in`,
      licenseNumber: licenseNumber.trim(),
      licenseExpiry,
      bankDetails: bankDetails.trim(),
      salaryPackage: salaryPackage.trim(),
      assignedVehicle: regOnly,
      corridorOrHub: 'Chennai Central Hub',
    });
    setFullName('');
    setMobile('+91 ');
    setEmail('');
    setLicenseNumber('TN');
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
          {37 + drivers.length} Active HMV Drivers • Tamil Nadu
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
                  <button
                    type="button"
                    onClick={() => onResetDriverPassword(driver.id)}
                    className="px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
                  >
                    Reset Password
                  </button>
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
        <article className="max-w-3xl rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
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
                Monthly Base Salary + Batta
              </label>
              <input
                type="text"
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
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
                className="px-gutter-xl py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                Save Driver &amp; Generate Credentials
              </button>
            </div>
          </form>
        </article>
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
    </section>
  );
};
