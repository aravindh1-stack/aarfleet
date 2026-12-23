import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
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
  }) => Promise<void> | void;
  onResetDriverPassword: (driverId: string) => Promise<void> | void;
  onToggleDriverAccountStatus: (driverId: string) => Promise<void> | void;
  onUpdateAttendanceStatus: (driverId: string, status: AttendanceStatus) => void;
  onSetDriverAttendanceDate?: (
    driverId: string,
    date: string,
    status: AttendanceStatus
  ) => Promise<void> | void;
  onEditDriver?: (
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
  ) => Promise<void> | void;
}

function statusToCode(status?: AttendanceStatus): 'P' | 'T' | 'L' | 'A' {
  if (status === 'On Trip') return 'T';
  if (status === 'Leave') return 'L';
  if (status === 'Absent') return 'A';
  return 'P';
}

function cycleStatus(code: 'P' | 'T' | 'L' | 'A'): AttendanceStatus {
  if (code === 'P') return 'On Trip';
  if (code === 'T') return 'Leave';
  if (code === 'L') return 'Absent';
  return 'Present';
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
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
}) => {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [salaryPackage, setSalaryPackage] = useState('Monthly');
  const [assignedVehicle, setAssignedVehicle] = useState(
    vehicles[0]?.regNumber || 'Unassigned'
  );
  const [isSaving, setIsSaving] = useState(false);

  const now = new Date();
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const monthLabel = now.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const dayCount = Math.min(22, now.getDate() || 22);
  const days = useMemo(
    () => Array.from({ length: Math.max(14, dayCount) }, (_, i) => i + 1),
    [dayCount]
  );

  const attendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    for (const rec of attendance) {
      map.set(`${rec.driverId}::${rec.date}`, rec.status);
    }
    return map;
  }, [attendance]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim() || !licenseNumber.trim()) return;
    setIsSaving(true);
    try {
      await onAddDriver({
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiry,
        bankDetails: 'Linked Payroll',
        salaryType: salaryPackage === 'Load-based' ? 'trip_based' : 'monthly',
        salaryPackage,
        baseSalary: 0,
        assignedVehicle,
        corridorOrHub: '',
      });
      setName('');
      setMobile('');
      setEmail('');
      setLicenseNumber('');
      setLicenseExpiry('');
      onNavigateOffice('/office/drivers');
    } finally {
      setIsSaving(false);
    }
  };

  if (activeTab === 'add') {
    return (
      <section className="af-rise">
        <div className="af-page-head">
          <div>
            <h1>Add driver</h1>
            <p>Creates a driver profile and generates a DRV login username.</p>
          </div>
          <button
            type="button"
            className="af-btn af-btn-light"
            onClick={() => onNavigateOffice('/office/drivers')}
          >
            Back to Drivers
          </button>
        </div>

        <form
          onSubmit={handleAddSubmit}
          className="af-card"
          style={{ maxWidth: 680, display: 'grid', gap: 16 }}
        >
          <div className="af-g2">
            <div className="af-fld">
              <label htmlFor="af-d-name">Full name *</label>
              <input
                id="af-d-name"
                required
                placeholder="e.g. Karthik R"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="af-fld">
              <label htmlFor="af-d-mob">Mobile number *</label>
              <input
                id="af-d-mob"
                required
                type="tel"
                placeholder="+91 98765 43210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
            <div className="af-fld">
              <label htmlFor="af-d-lic">Driving license number *</label>
              <input
                id="af-d-lic"
                required
                placeholder="TN30 20200012345"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="af-mono"
              />
            </div>
            <div className="af-fld">
              <label htmlFor="af-d-exp">License expiry</label>
              <input
                id="af-d-exp"
                type="date"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
              />
            </div>
            <div className="af-fld">
              <label htmlFor="af-d-veh">Assigned vehicle</label>
              <select
                id="af-d-veh"
                value={assignedVehicle}
                onChange={(e) => setAssignedVehicle(e.target.value)}
              >
                <option value="Unassigned">Unassigned</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.regNumber}>
                    {v.regNumber} · {v.type}
                  </option>
                ))}
              </select>
            </div>
            <div className="af-fld">
              <label htmlFor="af-d-sal">Pay model</label>
              <select
                id="af-d-sal"
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
              >
                <option value="Monthly">Monthly</option>
                <option value="Load-based">Load-based</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="af-btn af-btn-light"
              onClick={() => onNavigateOffice('/office/drivers')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="af-btn af-btn-dark"
              disabled={isSaving}
            >
              {isSaving ? 'Creating…' : 'Create driver'}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="af-rise" aria-label="Drivers and attendance">
      <div className="af-page-head">
        <div>
          <h1>Drivers and attendance</h1>
          <p>
            {monthLabel}. Drivers sign in with the username you share.
          </p>
        </div>
        <button
          type="button"
          className="af-btn af-btn-dark"
          onClick={() => onNavigateOffice('/office/drivers/new')}
        >
          <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
          <span>Add driver</span>
        </button>
      </div>

      <div className="af-split">
        {/* Attendance Heatmap */}
        <div className="af-card">
          <div className="af-card-head">
            <h2>Attendance</h2>
            <span className="af-small af-muted">Click any cell to toggle status</span>
          </div>

          {drivers.length === 0 ? (
            <div className="af-empty">No drivers registered yet.</div>
          ) : (
            <div className="af-heat">
              <table>
                <thead>
                  <tr>
                    <th />
                    {days.map((d) => {
                      const isSun = new Date(year, monthIdx, d).getDay() === 0;
                      return (
                        <th key={d} scope="col" className={isSun ? 'sun' : ''}>
                          {d}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {drivers.map((dr) => (
                    <tr key={dr.id}>
                      <td className="nm">{dr.name}</td>
                      {days.map((d) => {
                        const isoDate = `${year}-${String(monthIdx + 1).padStart(
                          2,
                          '0'
                        )}-${String(d).padStart(2, '0')}`;
                        const existing = attendanceMap.get(`${dr.id}::${isoDate}`);
                        const code = statusToCode(existing);
                        return (
                          <td
                            key={d}
                            className={`c af-h${code}`}
                            title={`${dr.name}, ${isoDate}: ${existing || 'Present'}`}
                            onClick={() => {
                              const next = cycleStatus(code);
                              if (onSetDriverAttendanceDate) {
                                void onSetDriverAttendanceDate(dr.id, isoDate, next);
                              } else {
                                onUpdateAttendanceStatus(dr.id, next);
                              }
                            }}
                          >
                            {code}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="af-legend">
            <span>
              <i className="af-hP" />P Present
            </span>
            <span>
              <i className="af-hT" />T On a trip
            </span>
            <span>
              <i className="af-hL" />L Leave
            </span>
            <span>
              <i className="af-hA" />A Absent
            </span>
          </div>
        </div>

        {/* Driver logins list */}
        <div className="af-card af-drv">
          <div className="af-card-head">
            <h2>Driver logins</h2>
          </div>

          {drivers.length === 0 ? (
            <div className="af-empty">Add a driver to issue login IDs.</div>
          ) : (
            <ul>
              {drivers.map((d) => {
                const isBlocked = d.accountStatus === 'Blocked';
                const latest = attendance.find((a) => a.driverId === d.id);
                const isOnTrip = latest?.status === 'On Trip';
                return (
                  <li key={d.id}>
                    <div
                      className="af-avatar"
                      style={{
                        background: isBlocked
                          ? 'var(--red-soft)'
                          : isOnTrip
                            ? 'var(--amber)'
                            : 'var(--mint)',
                      }}
                      aria-hidden="true"
                    >
                      {getInitials(d.name)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: 'block', fontSize: 14 }}>{d.name}</b>
                      <div className="af-small af-muted">
                        <span className="af-mono">{d.username}</span> ·{' '}
                        {d.salaryPackage || 'Monthly'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
                      <span
                        className={`af-pill ${
                          isBlocked
                            ? 'af-s-work'
                            : isOnTrip
                              ? 'af-s-transit'
                              : 'af-s-avail'
                        }`}
                      >
                        {isBlocked ? 'Blocked' : isOnTrip ? 'On trip' : 'Free'}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="af-linkbtn"
                          style={{ fontSize: 12 }}
                          onClick={() => void onResetDriverPassword(d.id)}
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          className="af-linkbtn"
                          style={{ fontSize: 12 }}
                          onClick={() => void onToggleDriverAccountStatus(d.id)}
                        >
                          {isBlocked ? 'Unblock' : 'Block'}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
