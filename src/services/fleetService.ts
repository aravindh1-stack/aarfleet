import { INITIAL_FLEET_STATE } from '../data/initialData';
import type {
  AuthUser,
  CompanyWorkspace,
  Driver,
  DriverTripStep,
  FleetAppState,
  OfficeAccountRecord,
  TripStatus,
} from '../types/fleet';

const STATE_STORAGE_KEY = 'aarfleet-command-state-v2';
const SESSION_STORAGE_KEY = 'aarfleet-auth-session-v1';

/**
 * Supabase-ready client service boundary.
 * All records carry `company_id` and RBAC `role` metadata so Antigravity
 * can replace localStorage reads/writes with Supabase Auth + PostgreSQL RLS queries.
 */
export function loadFleetState(): FleetAppState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FleetAppState;
      if (parsed && parsed.company && Array.isArray(parsed.drivers)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_FLEET_STATE;
}

export function saveFleetState(state: FleetAppState): void {
  try {
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAuthSession(): AuthUser | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_STORAGE_KEY) ||
      localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as AuthUser;
    }
  } catch {
    // Ignore
  }
  return null;
}

export function saveAuthSession(user: AuthUser | null, remember = true): void {
  try {
    if (user) {
      if (remember) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
      }
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function generateTempPassword(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateDriverUsername(
  vehicleReg: string,
  existingDrivers: Driver[]
): string {
  const cleaned = vehicleReg.replace(/\s+/g, '').toUpperCase();
  const rtoMatch = cleaned.match(/^([A-Z]{2}\d{2})/);
  const rtoPrefix = rtoMatch ? rtoMatch[1] : 'TN01';
  const nextSeq = String(existingDrivers.length + 1).padStart(3, '0');
  let candidate = `DRV-${rtoPrefix}-${nextSeq}`;
  let counter = existingDrivers.length + 1;
  while (existingDrivers.some((d) => d.username.toUpperCase() === candidate)) {
    counter += 1;
    candidate = `DRV-${rtoPrefix}-${String(counter).padStart(3, '0')}`;
  }
  return candidate;
}

export interface LoginResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

function normalizePhone(val: string): string {
  return val.replace(/[^\d]/g, '').slice(-10);
}

export function authenticateUser(
  state: FleetAppState,
  identifier: string,
  password: string,
  driverOnly = false
): LoginResult {
  const idTrim = identifier.trim().toLowerCase();
  const phoneDigits = normalizePhone(identifier);

  if (!idTrim || !password) {
    return { ok: false, error: 'Enter your username, phone, or email and password.' };
  }

  // Check driver accounts first
  const matchedDriver = state.drivers.find((d) => {
    const uMatch = d.username.toLowerCase() === idTrim;
    const eMatch = d.email.toLowerCase() === idTrim;
    const pMatch = phoneDigits.length === 10 && normalizePhone(d.mobile) === phoneDigits;
    return uMatch || eMatch || pMatch;
  });

  if (matchedDriver) {
    if (matchedDriver.accountStatus === 'Blocked') {
      return {
        ok: false,
        error:
          'This driver account is suspended. Contact Chennai Central Hub dispatcher to reactivate access.',
      };
    }
    if (matchedDriver.tempPassword !== password) {
      return { ok: false, error: 'Invalid password for driver account.' };
    }
    return {
      ok: true,
      user: {
        id: matchedDriver.id,
        company_id: matchedDriver.company_id,
        role: 'driver',
        name: matchedDriver.name,
        username: matchedDriver.username,
        phone: matchedDriver.mobile,
        email: matchedDriver.email,
        title: `HMV Driver · ${matchedDriver.assignedVehicle}`,
        driver_id: matchedDriver.id,
      },
    };
  }

  if (driverOnly) {
    return {
      ok: false,
      error: 'Driver ID or mobile number not found. Use Office Login for staff accounts.',
    };
  }

  // Check office RBAC accounts (admin, dispatcher, accountant)
  const matchedOffice = state.officeAccounts.find((acc) => {
    const uMatch = acc.username.toLowerCase() === idTrim;
    const eMatch = acc.email.toLowerCase() === idTrim;
    const pMatch = phoneDigits.length === 10 && normalizePhone(acc.phone) === phoneDigits;
    return uMatch || eMatch || pMatch;
  });

  if (!matchedOffice) {
    return { ok: false, error: 'Account not found. Check your username, phone, or email.' };
  }

  if (matchedOffice.account_status === 'Blocked') {
    return { ok: false, error: 'Account access is currently suspended.' };
  }

  if (matchedOffice.password !== password) {
    return { ok: false, error: 'Incorrect password. Try again.' };
  }

  return {
    ok: true,
    user: {
      id: matchedOffice.id,
      company_id: matchedOffice.company_id,
      role: matchedOffice.role,
      name: matchedOffice.name,
      username: matchedOffice.username,
      phone: matchedOffice.phone,
      email: matchedOffice.email,
      title: matchedOffice.title,
    },
  };
}

export function mapDriverStepToOfficeStatus(step: DriverTripStep): TripStatus {
  switch (step) {
    case 'Accepted':
      return 'Dispatched';
    case 'En Route':
      return 'On Time';
    case 'Reached':
      return 'On Time';
    case 'Loading':
      return 'Loading at Dock 3';
    case 'Delivered':
      return 'Delivered';
  }
}

export function buildWhatsAppShareUrl(payload: {
  driverName: string;
  username: string;
  tempPassword: string;
  companyName: string;
  portalOrigin: string;
}): string {
  const message = `Welcome to ${payload.companyName} Driver Portal!\nLogin URL: ${payload.portalOrigin}/login\nUsername: ${payload.username}\nTemporary Password: ${payload.tempPassword}\nPlease log in to punch attendance and view assigned trips.`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function createCompanyWorkspaceAndAdmin(
  baseState: FleetAppState,
  payload: {
    companyName: string;
    ownerName: string;
    contact: string;
    password: string;
    gstin: string;
  }
): { nextState: FleetAppState; adminUser: AuthUser } {
  const cleanCompany = payload.companyName.trim();
  const cleanOwner = payload.ownerName.trim();
  const cleanContact = payload.contact.trim();
  const cleanGstin = payload.gstin.trim().toUpperCase();

  const slug =
    cleanCompany
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 18) || 'workspace';
  const suffix = Math.random().toString(36).slice(2, 6);
  const newCompanyId = `cmp_${slug}_${suffix}`;

  const initials = cleanCompany
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('')
    .slice(0, 3) || 'AAF';

  const derivedStateCode = /^\d{2}/.test(cleanGstin) ? cleanGstin.slice(0, 2) : '33';
  const isEmail = cleanContact.includes('@');
  const usernameBase =
    cleanOwner
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '') || 'admin';

  const email = isEmail ? cleanContact.toLowerCase() : `${usernameBase}@${slug}.in`;
  const phone = isEmail ? '+91 98400 10000' : cleanContact;

  const newCompany: CompanyWorkspace = {
    ...baseState.company,
    company_id: newCompanyId,
    name: cleanCompany,
    gstin: cleanGstin || baseState.company.gstin,
    state_code: derivedStateCode,
    invoice_prefix: `${initials}/26-27/`,
  };

  const adminId = `usr_admin_${Date.now()}`;
  const adminAccount: OfficeAccountRecord = {
    id: adminId,
    company_id: newCompanyId,
    role: 'admin',
    name: cleanOwner,
    username: usernameBase,
    phone,
    email,
    title: 'Managing Director',
    password: payload.password,
    account_status: 'Active',
  };

  const adminUser: AuthUser = {
    id: adminAccount.id,
    company_id: adminAccount.company_id,
    role: adminAccount.role,
    name: adminAccount.name,
    username: adminAccount.username,
    phone: adminAccount.phone,
    email: adminAccount.email,
    title: adminAccount.title,
  };

  const nextState: FleetAppState = {
    ...baseState,
    company: newCompany,
    officeAccounts: [
      adminAccount,
      ...baseState.officeAccounts
        .filter((acc) => acc.email.toLowerCase() !== email.toLowerCase())
        .map((acc) => ({ ...acc, company_id: newCompanyId })),
    ],
    trips: baseState.trips.map((t) => ({ ...t, company_id: newCompanyId })),
    leads: baseState.leads.map((l) => ({ ...l, company_id: newCompanyId })),
    vehicles: baseState.vehicles.map((v) => ({ ...v, company_id: newCompanyId })),
    drivers: baseState.drivers.map((d) => ({ ...d, company_id: newCompanyId })),
    attendance: baseState.attendance.map((a) => ({ ...a, company_id: newCompanyId })),
    dutyLogs: baseState.dutyLogs.map((d) => ({ ...d, company_id: newCompanyId })),
    fuelLogs: baseState.fuelLogs.map((f) => ({ ...f, company_id: newCompanyId })),
    invoices: baseState.invoices.map((i) => ({ ...i, company_id: newCompanyId })),
    integrations: baseState.integrations.map((item) => ({
      ...item,
      company_id: newCompanyId,
    })),
    expiryAlerts: baseState.expiryAlerts.map((e) => ({
      ...e,
      company_id: newCompanyId,
    })),
  };

  return { nextState, adminUser };
}

export interface GoogleAuthResult {
  ok: boolean;
  notice?: string;
}

/**
 * Production Google OAuth hook ready for Supabase (`supabase.auth.signInWithOAuth({ provider: 'google' })`).
 */
export function initiateGoogleAuth(): GoogleAuthResult {
  return {
    ok: false,
    notice:
      'Google OAuth is ready to connect via Supabase (VITE_SUPABASE_URL) in Antigravity. Use your workspace email, phone, or DRV username to sign in now.',
  };
}
