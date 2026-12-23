import { requireSupabase, supabase } from '../lib/supabase';
import type {
  AccountStatus,
  AttendanceRecord,
  AttendanceStatus,
  AuthContext,
  AuthUser,
  BookingTrip,
  CompanyOnboardingRequest,
  CompanyWorkspace,
  Driver,
  DriverTripStep,
  DutyLog,
  ExpiryAlert,
  FleetAppState,
  FuelLog,
  GeneratedCredentialsPayload,
  GstInvoice,
  HubItem,
  IntegrationItem,
  InvoiceStatus,
  LeadItem,
  LeadStage,
  PlatformAuditLog,
  SuperAdminDashboardKpis,
  SuperAdminTenantItem,
  SuperAdminTenantSnapshot,
  TripStatus,
  UserRole,
  Vehicle,
  VehicleStatus,
} from '../types/fleet';

export const EMPTY_COMPANY: CompanyWorkspace = {
  company_id: '',
  name: 'AarFleet Workspace',
  hub_city: '',
  gstin: '',
  state_code: '33',
  invoice_prefix: 'INV-',
  fc_alert_days: 15,
  permit_alert_days: 15,
  min_mileage_km_l: 3.2,
};

export const EMPTY_FLEET_STATE: FleetAppState = {
  company: EMPTY_COMPANY,
  officeAccounts: [],
  trips: [],
  selectedBookingId: '',
  leads: [],
  vehicles: [],
  drivers: [],
  attendance: [],
  dutyLogs: [],
  fuelLogs: [],
  invoices: [],
  integrations: [],
  hubs: [],
  expiryAlerts: [],
  activeDriverId: '',
};

const DEFAULT_INTEGRATION_PROVIDERS: Array<{
  provider: string;
  description: string;
  endpointHint: string;
}> = [
  {
    provider: 'FASTag Toll Auto-Sync (NETC)',
    description: 'Auto-ingest NHAI plaza deductions directly into booking toll_amount.',
    endpointHint: 'https://netc.npci.org.in/v2/toll-feed',
  },
  {
    provider: 'GPS Telemetry Webhook (WheelsEye / Fleetx)',
    description: 'Real-time corridor pings & odometer verification.',
    endpointHint: 'wss://telemetry.aarfleet.in/stream',
  },
  {
    provider: 'WhatsApp Business Dispatch Bot',
    description: 'Send DRV credentials, trip updates, and POD links via WhatsApp.',
    endpointHint: 'https://graph.facebook.com/v20.0/messages',
  },
  {
    provider: 'Tally / Zoho Books GST Ledger',
    description: 'Sync CGST/SGST/IGST invoices and GSTR-1 ledgers.',
    endpointHint: 'https://books.zoho.in/api/v3/invoices',
  },
];

// ==================== MAPPERS ====================

function mapDispatchStatusToUi(status: string): {
  tripStatus: TripStatus;
  driverStep: DriverTripStep;
} {
  switch (status) {
    case 'assigned':
      return { tripStatus: 'Dispatched', driverStep: 'Accepted' };
    case 'en_route':
      return { tripStatus: 'On Time', driverStep: 'En Route' };
    case 'reached':
      return { tripStatus: 'On Time', driverStep: 'Reached' };
    case 'loading':
      return { tripStatus: 'Loading at Dock 3', driverStep: 'Loading' };
    case 'in_transit':
      return { tripStatus: 'On Time', driverStep: 'En Route' };
    case 'delivered':
      return { tripStatus: 'Delivered', driverStep: 'Delivered' };
    default:
      return { tripStatus: 'Dispatched', driverStep: 'Accepted' };
  }
}

export function mapUiStepToDispatchStatus(
  step: DriverTripStep
): 'assigned' | 'en_route' | 'reached' | 'loading' | 'delivered' {
  switch (step) {
    case 'Accepted':
      return 'assigned';
    case 'En Route':
      return 'en_route';
    case 'Reached':
      return 'reached';
    case 'Loading':
      return 'loading';
    case 'Delivered':
      return 'delivered';
  }
}

export function mapUiTripStatusToDispatchStatus(
  status: TripStatus
): 'assigned' | 'en_route' | 'reached' | 'loading' | 'in_transit' | 'delivered' {
  switch (status) {
    case 'Dispatched':
      return 'assigned';
    case 'On Time':
      return 'en_route';
    case 'Loading at Dock 3':
      return 'loading';
    case 'Toll Delay':
    case 'Breakdown':
      return 'in_transit';
    case 'Delivered':
      return 'delivered';
  }
}

function mapStageFromDb(stage: string): LeadStage {
  switch (stage) {
    case 'contacted':
      return 'Contacted';
    case 'quoted':
      return 'Quoted';
    case 'converted':
      return 'Converted';
    default:
      return 'New';
  }
}

export function mapStageToDb(stage: LeadStage): 'new' | 'contacted' | 'quoted' | 'converted' {
  return stage.toLowerCase() as 'new' | 'contacted' | 'quoted' | 'converted';
}

function mapAttendanceFromDb(status: string): AttendanceStatus {
  switch (status) {
    case 'on_trip':
      return 'On Trip';
    case 'leave':
      return 'Leave';
    case 'absent':
      return 'Absent';
    default:
      return 'Present';
  }
}

export function mapAttendanceToDb(
  status: AttendanceStatus
): 'present' | 'on_trip' | 'leave' | 'absent' {
  switch (status) {
    case 'On Trip':
      return 'on_trip';
    case 'Leave':
      return 'leave';
    case 'Absent':
      return 'absent';
    default:
      return 'present';
  }
}

function mapVehicleStatusFromDb(status: string, dates: Array<string | null>, alertDays: number): VehicleStatus {
  const lower = (status || '').toLowerCase();
  if (lower === 'grounded' || lower === 'maintenance') return 'Grounded';
  const now = Date.now();
  const thresholdMs = alertDays * 86400000;
  for (const d of dates) {
    if (!d) continue;
    const ts = new Date(d).getTime();
    if (!Number.isNaN(ts) && ts - now <= thresholdMs) {
      return 'Expiring';
    }
  }
  return 'Active';
}

function mapInvoiceStatusFromDb(status: string): InvoiceStatus {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'overdue':
      return 'Overdue';
    default:
      return 'Pending';
  }
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDateShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildExpiryAlerts(
  companyId: string,
  vehicles: Vehicle[],
  drivers: Driver[],
  alertDays: number
): ExpiryAlert[] {
  const alerts: ExpiryAlert[] = [];
  const now = Date.now();

  const checkDate = (
    id: string,
    subject: string,
    documentName: string,
    dateStr: string,
    isDriver = false
  ) => {
    if (!dateStr || dateStr === '—') return;
    const ts = new Date(dateStr).getTime();
    if (Number.isNaN(ts)) return;
    const daysLeft = Math.ceil((ts - now) / 86400000);
    if (daysLeft <= alertDays) {
      alerts.push({
        id,
        company_id: companyId,
        subject,
        documentName,
        urgencyLabel:
          daysLeft < 0
            ? `Expired ${Math.abs(daysLeft)}d ago`
            : daysLeft === 0
              ? 'Expires today'
              : `Expires in ${daysLeft}d`,
        severity: daysLeft <= 5 ? 'error' : 'warning',
        isDriver,
      });
    }
  };

  for (const v of vehicles) {
    checkDate(`exp-fc-${v.id}`, v.regNumber, 'Fitness Certificate (FC)', v.fcExpiry);
    checkDate(`exp-pm-${v.id}`, v.regNumber, 'National / State Permit', v.permitExpiry);
    checkDate(`exp-in-${v.id}`, v.regNumber, 'Motor Insurance', v.insuranceExpiry);
  }

  for (const d of drivers) {
    checkDate(`exp-dl-${d.id}`, d.name, 'HMV Driving License', d.licenseExpiry, true);
  }

  return alerts;
}

// ==================== PAGINATION & COLUMN PROJECTIONS ====================

export const DEFAULT_PAGE_SIZE = 50;
export const MIN_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 50;

export interface PaginationOptions {
  page?: number;
  pageSize?: number;
}

export function clampPageSize(pageSize = DEFAULT_PAGE_SIZE): number {
  return Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, Math.floor(pageSize)));
}

export function getPageRange(options?: PaginationOptions): [number, number] {
  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const size = clampPageSize(options?.pageSize);
  const from = (page - 1) * size;
  return [from, from + size - 1];
}

const VEHICLE_COLUMNS =
  'id, company_id, reg_number, vehicle_type, rc_expiry, fc_expiry, permit_expiry, insurance_expiry, status, created_at';
const DRIVER_COLUMNS =
  'id, company_id, user_id, username, full_name, phone, license_number, license_expiry, salary_type, base_salary, assigned_vehicle_id, account_status, created_at';
const ATTENDANCE_COLUMNS =
  'id, company_id, driver_id, date, check_in_at, check_out_at, status';
const LEAD_COLUMNS =
  'id, company_id, customer_name, phone, source, origin, destination, estimated_value, stage, created_at';
const BOOKING_COLUMNS =
  'id, company_id, booking_code, customer_name, customer_gstin, origin, destination, trip_start_date, expected_return_date, estimated_km, pickup_eta, vehicle_id, driver_id, freight_amount, toll_amount, driver_batta, advance_paid, dispatch_status, created_at';
const DUTY_LOG_COLUMNS =
  'id, company_id, booking_id, vehicle_id, driver_id, start_odometer, end_odometer, distance_km, verification_status, logged_at';
const FUEL_LOG_COLUMNS =
  'id, company_id, booking_id, vehicle_id, driver_id, liters, cost, odometer_at_fill, computed_mileage, low_mileage_flag, station_name, receipt_url, filled_at';
const INVOICE_COLUMNS =
  'id, company_id, booking_id, invoice_number, subtotal, cgst, sgst, igst, total_amount, paid_amount, payment_status, issued_at';
const INTEGRATION_COLUMNS = 'id, company_id, provider, is_enabled, config_json';
const HUB_COLUMNS = 'id, company_id, name, city, address, created_at';

export interface DashboardKpis {
  total_vehicles: number;
  active_vehicles: number;
  grounded_vehicles: number;
  active_trips: number;
  delivered_trips: number;
  total_leads: number;
  open_leads: number;
  pipeline_value: number;
  total_revenue: number;
  collected_revenue: number;
  pending_receivables: number;
  overdue_invoices: number;
  expiring_vehicles: number;
}

export async function fetchDashboardKpis(companyId: string): Promise<DashboardKpis> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_dashboard_kpis', {
    p_company_id: companyId,
  });
  if (error) throw error;
  return data as DashboardKpis;
}

// ==================== AUTH & WORKSPACE ====================

export async function resolveAuthContext(): Promise<AuthContext> {
  if (!supabase) return { status: 'unauthenticated' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return { status: 'unauthenticated' };

  const meta = user.user_metadata || {};

  // 1. Check Platform Admin (AarGa Hub)
  const { data: paRow } = await supabase
    .from('platform_admins')
    .select('id, email, full_name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (paRow) {
    return {
      status: 'platform_admin',
      user: {
        id: user.id,
        company_id: 'platform',
        role: 'platform_admin',
        name: paRow.full_name || meta.full_name || 'AarGa Hub Admin',
        username: 'aarga.admin',
        phone: user.phone || '',
        email: paRow.email || user.email || '',
        title: 'AarGa Hub · Platform Admin',
      },
    };
  }

  // 2. Check active company membership
  const { data: membership, error: memErr } = await supabase
    .from('company_users')
    .select('company_id, role, status')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!memErr && membership) {
    // Check if the tenant company is suspended
    const { data: cmpStatus } = await supabase
      .from('companies')
      .select('name, status')
      .eq('id', membership.company_id)
      .maybeSingle();

    if (cmpStatus?.status === 'suspended') {
      return {
        status: 'suspended',
        companyName: cmpStatus.name || 'Your Agency',
      };
    }

    const role = membership.role as UserRole;

    if (role === 'driver') {
      const { data: drv } = await supabase
        .from('drivers')
        .select('id, username, full_name, phone')
        .eq('user_id', user.id)
        .eq('company_id', membership.company_id)
        .limit(1)
        .maybeSingle();

      return {
        status: 'workspace_member',
        user: {
          id: user.id,
          company_id: membership.company_id,
          role: 'driver',
          name: drv?.full_name || meta.full_name || user.email || 'Driver',
          username: drv?.username || meta.username || user.email || 'DRV',
          phone: drv?.phone || user.phone || '',
          email: user.email || '',
          title: 'HMV Driver',
          driver_id: drv?.id,
        },
      };
    }

    return {
      status: 'workspace_member',
      user: {
        id: user.id,
        company_id: membership.company_id,
        role,
        name: meta.full_name || user.email?.split('@')[0] || 'Workspace User',
        username: meta.username || user.email?.split('@')[0] || 'admin',
        phone: user.phone || '',
        email: user.email || '',
        title:
          role === 'admin'
            ? 'Managing Director · Admin'
            : role === 'dispatcher'
              ? 'Corridor Dispatcher'
              : 'GST & Billing Lead',
      },
    };
  }

  // 3. Check pending / rejected onboarding request
  const { data: reqRow } = await supabase
    .from('company_onboarding_requests')
    .select('*')
    .eq('owner_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (reqRow && reqRow.approval_status !== 'approved') {
    return {
      status: 'pending_approval',
      request: reqRow as CompanyOnboardingRequest,
      email: user.email || reqRow.contact_email || '',
    };
  }

  return {
    status: 'unassigned',
    email: user.email || '',
    fullName: meta.full_name || user.user_metadata?.name || '',
  };
}

export async function resolveCurrentAuthSession(): Promise<AuthUser | null> {
  const ctx = await resolveAuthContext();
  if (ctx.status === 'workspace_member' || ctx.status === 'platform_admin') {
    return ctx.user;
  }
  return null;
}

export async function submitAgencyOnboardingRequest(payload: {
  legalName: string;
  tradeName: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  stateName: string;
  gstin: string;
  fleetSize: number;
  password: string;
}): Promise<AuthContext> {
  const client = requireSupabase();
  const { data: existingSession } = await client.auth.getSession();
  const token = existingSession.session?.access_token;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/onboarding/submit', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Failed to submit onboarding application.');
  }

  if (!token) {
    const { error: signInErr } = await client.auth.signInWithPassword({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });
    if (signInErr) {
      throw new Error(signInErr.message);
    }
  }

  return resolveAuthContext();
}

export async function signInWithIdentifier(
  identifier: string,
  password: string,
  driverOnly = false
): Promise<AuthContext> {
  const client = requireSupabase();
  const trimmed = identifier.trim();
  if (!trimmed || !password) {
    throw new Error('Enter your email, phone, or DRV username and password.');
  }

  let authEmail = trimmed.toLowerCase();
  if (!trimmed.includes('@')) {
    const res = await fetch('/api/auth/resolve-identifier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: trimmed }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.email) {
      if (body?.error) {
        throw new Error(body.error);
      }
      if (res.status >= 500 || body === null) {
        throw new Error(
          `Login server error (${res.status}). Check that API routes and SUPABASE_SERVICE_ROLE_KEY are configured on Vercel.`
        );
      }
      throw new Error('Account not found.');
    }
    authEmail = body.email;
  }

  const { error: signInErr } = await client.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (signInErr) {
    throw new Error(signInErr.message);
  }

  const ctx = await resolveAuthContext();
  if (ctx.status === 'suspended') {
    await client.auth.signOut();
    throw new Error(
      `${ctx.companyName} is currently suspended by AarGa Hub. Contact support@aarga.org.`
    );
  }

  if (ctx.status === 'unassigned' || ctx.status === 'unauthenticated') {
    await client.auth.signOut();
    throw new Error(
      'Your email is not registered yet. Agency Owners can register via Create a workspace.'
    );
  }

  if (driverOnly && (ctx.status !== 'workspace_member' || ctx.user.role !== 'driver')) {
    await client.auth.signOut();
    throw new Error('Please use Office Login for staff accounts.');
  }

  return ctx;
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function initiateGoogleOAuth(intent: 'login' | 'signup' = 'login'): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback?intent=${intent}`,
    },
  });
  if (error) throw new Error(error.message);
}

export async function fetchOnboardingRequestsAdmin(): Promise<CompanyOnboardingRequest[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('company_onboarding_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load agency onboarding requests.');
  }
  return (data || []) as CompanyOnboardingRequest[];
}

export async function fetchSuperAdminDashboard(): Promise<{
  kpis: SuperAdminDashboardKpis;
  recentPending: CompanyOnboardingRequest[];
}> {
  const token = await getAccessToken();
  const res = await fetch('/api/super-admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to load Super Admin dashboard.');
  return body;
}

export async function fetchSuperAdminTenants(): Promise<SuperAdminTenantItem[]> {
  const token = await getAccessToken();
  const res = await fetch('/api/super-admin/tenants', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to load tenants.');
  return (body.tenants || []) as SuperAdminTenantItem[];
}

export async function updateTenantPlanTier(
  companyId: string,
  planTier: 'starter' | 'growth' | 'enterprise'
): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(`/api/super-admin/tenants/${companyId}/plan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ planTier }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to update plan tier.');
}

export async function updateTenantStatus(
  companyId: string,
  status: 'active' | 'suspended'
): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(`/api/super-admin/tenants/${companyId}/status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to update tenant status.');
}

export async function fetchTenantSnapshot(
  companyId: string
): Promise<SuperAdminTenantSnapshot> {
  const token = await getAccessToken();
  const res = await fetch(`/api/super-admin/tenants/${companyId}/snapshot`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to load tenant snapshot.');
  return body as SuperAdminTenantSnapshot;
}

export async function addTenantAuditNote(
  companyId: string,
  note: string
): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(`/api/super-admin/tenants/${companyId}/audit-note`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ note }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to save audit note.');
}

export async function fetchPlatformAuditLogs(): Promise<PlatformAuditLog[]> {
  const token = await getAccessToken();
  const res = await fetch('/api/super-admin/audit', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Failed to load platform audit logs.');
  return body.logs || [];
}

export async function decideOnboardingRequestAdmin(
  requestId: string,
  decision: 'approved' | 'rejected' | 'info_requested',
  reviewNote?: string
): Promise<CompanyOnboardingRequest> {
  const token = await getAccessToken();
  const res = await fetch('/api/admin/approvals/decide', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ requestId, decision, reviewNote }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Failed to update onboarding decision.');
  }
  return body.request as CompanyOnboardingRequest;
}

// ==================== WORKSPACE DATA LOADER ====================

export async function loadWorkspaceState(
  user: AuthUser,
  pagination?: PaginationOptions
): Promise<FleetAppState> {
  const client = requireSupabase();
  const [rangeFrom, rangeTo] = getPageRange(pagination);

  const { data: companyRow, error: cmpErr } = await client
    .from('companies')
    .select('*')
    .eq('id', user.company_id)
    .single();

  if (cmpErr || !companyRow) {
    throw new Error(cmpErr?.message || 'Failed to load company workspace.');
  }

  const taxCfg = (companyRow.tax_config || {}) as Record<string, any>;
  const company: CompanyWorkspace = {
    company_id: companyRow.id,
    name: companyRow.name,
    hub_city: companyRow.address || '',
    gstin: companyRow.gstin || '',
    state_code: companyRow.state_code || '33',
    invoice_prefix: companyRow.invoice_prefix || 'INV-',
    fc_alert_days: companyRow.expiry_alert_days ?? 15,
    permit_alert_days: companyRow.expiry_alert_days ?? 15,
    min_mileage_km_l: 3.2,
    cgst_enabled: taxCfg.cgst_enabled ?? true,
    cgst_rate: taxCfg.cgst_rate ?? 6,
    cgst_code: taxCfg.cgst_code ?? '996511',
    sgst_enabled: taxCfg.sgst_enabled ?? true,
    sgst_rate: taxCfg.sgst_rate ?? 6,
    sgst_code: taxCfg.sgst_code ?? '996511',
    igst_enabled: taxCfg.igst_enabled ?? true,
    igst_rate: taxCfg.igst_rate ?? 12,
    igst_code: taxCfg.igst_code ?? '996511',
  };

  if (user.role === 'driver') {
    const [drvRes, vehRes, attRes, bkgRes, dutyRes, fuelRes] = await Promise.all([
      client.from('drivers').select(DRIVER_COLUMNS).eq('company_id', user.company_id).range(rangeFrom, rangeTo),
      client.from('vehicles').select(VEHICLE_COLUMNS).eq('company_id', user.company_id).range(rangeFrom, rangeTo),
      client.from('driver_attendance').select(ATTENDANCE_COLUMNS).eq('company_id', user.company_id).order('date', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('bookings').select(BOOKING_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('duty_logs').select(DUTY_LOG_COLUMNS).eq('company_id', user.company_id).order('logged_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('fuel_logs').select(FUEL_LOG_COLUMNS).eq('company_id', user.company_id).order('filled_at', { ascending: false }).range(rangeFrom, rangeTo),
    ]);

    const vehicleMap = new Map<string, any>();
    (vehRes.data || []).forEach((v) => vehicleMap.set(v.id, v));

    const drivers: Driver[] = (drvRes.data || []).map((d) => {
      const veh = d.assigned_vehicle_id ? vehicleMap.get(d.assigned_vehicle_id) : null;
      return {
        id: d.id,
        company_id: d.company_id,
        role: 'driver',
        name: d.full_name,
        mobile: d.phone,
        email: '',
        licenseNumber: d.license_number,
        licenseExpiry: d.license_expiry || '',
        bankDetails: 'Linked Payroll',
        salaryPackage: d.salary_type || `₹${d.base_salary || 0}`,
        assignedVehicle: veh?.reg_number || 'Unassigned',
        corridorOrHub: company.hub_city,
        complianceStatus: 'HMV Valid',
        username: d.username,
        tempPassword: '••••••••',
        accountStatus: d.account_status === 'blocked' ? 'Blocked' : 'Active',
      };
    });

    const driverMap = new Map<string, Driver>();
    drivers.forEach((d) => driverMap.set(d.id, d));

    const attendance: AttendanceRecord[] = (attRes.data || []).map((a) => ({
      id: a.id,
      company_id: a.company_id,
      driverId: a.driver_id,
      driverName: driverMap.get(a.driver_id)?.name || user.name,
      date: a.date,
      checkIn: formatTimeShort(a.check_in_at),
      checkOut: formatTimeShort(a.check_out_at),
      shift: 'Morning Shift',
      status: mapAttendanceFromDb(a.status),
    }));

    const trips: BookingTrip[] = (bkgRes.data || []).map((b) => {
      const veh = b.vehicle_id ? vehicleMap.get(b.vehicle_id) : null;
      const drv = b.driver_id ? driverMap.get(b.driver_id) : null;
      const { tripStatus, driverStep } = mapDispatchStatusToUi(b.dispatch_status);
      const subtotal = Number(b.freight_amount || 0) + Number(b.toll_amount || 0);
      const gstAmount = Math.round(subtotal * 0.12);
      return {
        id: b.id,
        company_id: b.company_id,
        bookingCode: b.booking_code,
        vehicleReg: veh?.reg_number || 'Unassigned',
        vehicleType: veh?.vehicle_type || 'Commercial Truck',
        origin: b.origin,
        destination: b.destination,
        tripStartDate: b.trip_start_date || undefined,
        expectedReturnDate: b.expected_return_date || undefined,
        distanceKm: Number(b.estimated_km || 0),
        driverId: b.driver_id || '',
        driverName: drv?.name || user.name,
        driverPhone: drv?.mobile || user.phone,
        dispatchPhone: '+91 44 2681 9400',
        eta: b.pickup_eta ? formatTimeShort(b.pickup_eta) : 'Scheduled',
        status: tripStatus,
        driverStep,
        cargoSummary: 'Assigned Commercial Freight',
        consignee: b.customer_name,
        gstin: b.customer_gstin || '',
        baseFreight: Number(b.freight_amount || 0),
        fastagToll: Number(b.toll_amount || 0),
        gstType: 'intra',
        gstAmount,
        totalPayable: subtotal + gstAmount,
        advancePaid: Number(b.advance_paid || 0),
        driverBatta: Number(b.driver_batta || 0),
        battaStatus: 'Approved',
        telemetryNote: `Status: ${driverStep}`,
        nextPickup: `${b.destination} Hub`,
      };
    });

    const dutyLogs: DutyLog[] = (dutyRes.data || []).map((dl) => ({
      id: dl.id,
      company_id: dl.company_id,
      driverId: dl.driver_id,
      vehicleReg: vehicleMap.get(dl.vehicle_id)?.reg_number || 'Vehicle',
      startKm: Number(dl.start_odometer),
      endKm: Number(dl.end_odometer ?? dl.start_odometer),
      loggedAt: formatDateShort(dl.logged_at),
      status: dl.verification_status === 'verified' ? 'Completed' : 'On Duty',
    }));

    const fuelLogs: FuelLog[] = (fuelRes.data || []).map((fl) => ({
      id: fl.id,
      company_id: fl.company_id,
      driverId: fl.driver_id,
      vehicleReg: vehicleMap.get(fl.vehicle_id)?.reg_number || 'Vehicle',
      liters: Number(fl.liters),
      fuelCost: Number(fl.cost),
      odometerKm: fl.odometer_at_fill ? Number(fl.odometer_at_fill) : undefined,
      stationName: fl.station_name || undefined,
      receiptPhotoUrl: fl.receipt_url || undefined,
      distanceCovered: Math.round(Number(fl.liters) * Number(fl.computed_mileage || 3.2)),
      efficiencyKmPerL: Number(fl.computed_mileage || 0),
      loggedAt: `${formatDateShort(fl.filled_at)}${fl.station_name ? ` · ${fl.station_name}` : ''}`,
    }));

    return {
      ...EMPTY_FLEET_STATE,
      company,
      drivers,
      attendance,
      trips,
      dutyLogs,
      fuelLogs,
      activeDriverId: user.driver_id || drivers[0]?.id || '',
    };
  }

  // Office Roles (admin, dispatcher, accountant) — explicit columns + 25-50 row pagination
  const [vehRes, drvRes, attRes, leadRes, bkgRes, dutyRes, fuelRes, invRes, intRes, hubsRes] =
    await Promise.all([
      client.from('vehicles').select(VEHICLE_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('drivers').select(DRIVER_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('driver_attendance').select(ATTENDANCE_COLUMNS).eq('company_id', user.company_id).order('date', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('leads').select(LEAD_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('bookings').select(BOOKING_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('duty_logs').select(DUTY_LOG_COLUMNS).eq('company_id', user.company_id).order('logged_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('fuel_logs').select(FUEL_LOG_COLUMNS).eq('company_id', user.company_id).order('filled_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('invoices').select(INVOICE_COLUMNS).eq('company_id', user.company_id).order('issued_at', { ascending: false }).range(rangeFrom, rangeTo),
      client.from('integrations').select(INTEGRATION_COLUMNS).eq('company_id', user.company_id).range(rangeFrom, rangeTo),
      client.from('hubs').select(HUB_COLUMNS).eq('company_id', user.company_id).order('created_at', { ascending: false }).range(rangeFrom, rangeTo),
    ]);

  const rawVehicles = vehRes.data || [];
  const rawDrivers = drvRes.data || [];

  const driverNameByVehicleId = new Map<string, string>();
  const vehicleById = new Map<string, any>();
  rawVehicles.forEach((v) => vehicleById.set(v.id, v));
  rawDrivers.forEach((d) => {
    if (d.assigned_vehicle_id) {
      driverNameByVehicleId.set(d.assigned_vehicle_id, d.full_name);
    }
  });

  const vehicles: Vehicle[] = rawVehicles.map((v) => ({
    id: v.id,
    company_id: v.company_id,
    regNumber: v.reg_number,
    type: v.vehicle_type,
    assignedDriver: driverNameByVehicleId.get(v.id) || 'Unassigned',
    complianceNote: v.fc_expiry ? `FC valid till ${v.fc_expiry}` : 'Compliance dates pending',
    fcExpiry: v.fc_expiry || '',
    permitExpiry: v.permit_expiry || '',
    insuranceExpiry: v.insurance_expiry || '',
    status: mapVehicleStatusFromDb(
      v.status,
      [v.fc_expiry, v.permit_expiry, v.insurance_expiry, v.rc_expiry],
      company.fc_alert_days
    ),
  }));

  const drivers: Driver[] = rawDrivers.map((d) => {
    const veh = d.assigned_vehicle_id ? vehicleById.get(d.assigned_vehicle_id) : null;
    const expiryTs = d.license_expiry ? new Date(d.license_expiry).getTime() : NaN;
    const daysLeft = !Number.isNaN(expiryTs)
      ? Math.ceil((expiryTs - Date.now()) / 86400000)
      : undefined;
    return {
      id: d.id,
      company_id: d.company_id,
      role: 'driver',
      name: d.full_name,
      mobile: d.phone,
      email: '',
      licenseNumber: d.license_number,
      licenseExpiry: d.license_expiry || '',
      bankDetails: 'On File',
      salaryPackage: d.salary_type || `₹${d.base_salary || 0}`,
      assignedVehicle: veh?.reg_number || 'Unassigned',
      corridorOrHub: company.hub_city,
      complianceStatus:
        daysLeft !== undefined && daysLeft <= company.fc_alert_days
          ? 'Expiring Soon'
          : 'HMV Valid',
      daysToExpiry: daysLeft,
      username: d.username,
      tempPassword: '••••••••',
      accountStatus: (d.account_status || '').toLowerCase() === 'blocked' ? 'Blocked' : 'Active',
    };
  });

  const driverById = new Map<string, Driver>();
  drivers.forEach((d) => driverById.set(d.id, d));

  const attendance: AttendanceRecord[] = (attRes.data || []).map((a) => ({
    id: a.id,
    company_id: a.company_id,
    driverId: a.driver_id,
    driverName: driverById.get(a.driver_id)?.name || 'Driver',
    date: a.date,
    checkIn: formatTimeShort(a.check_in_at),
    checkOut: formatTimeShort(a.check_out_at),
    shift: 'Morning Shift',
    status: mapAttendanceFromDb(a.status),
  }));

  const leads: LeadItem[] = (leadRes.data || []).map((l) => ({
    id: l.id,
    company_id: l.company_id,
    source: l.source || 'Direct',
    company: l.customer_name,
    route: l.origin && l.destination ? `${l.origin} → ${l.destination}` : 'Corridor TBD',
    estimatedValue: Number(l.estimated_value || 0),
    stage: mapStageFromDb(l.stage),
    contactPerson: l.customer_name,
    phone: l.phone,
  }));

  const trips: BookingTrip[] = (bkgRes.data || []).map((b) => {
    const veh = b.vehicle_id ? vehicleById.get(b.vehicle_id) : null;
    const drv = b.driver_id ? driverById.get(b.driver_id) : null;
    const { tripStatus, driverStep } = mapDispatchStatusToUi(b.dispatch_status);
    const baseFreight = Number(b.freight_amount || 0);
    const fastagToll = Number(b.toll_amount || 0);
    const subtotal = baseFreight + fastagToll;
    const gstAmount = Math.round(subtotal * 0.12);
    const gstType =
      b.customer_gstin &&
      company.state_code &&
      !b.customer_gstin.startsWith(company.state_code.slice(0, 2))
        ? 'inter'
        : 'intra';

    return {
      id: b.id,
      company_id: b.company_id,
      bookingCode: b.booking_code,
      vehicleReg: veh?.reg_number || 'Unassigned',
      vehicleType: veh?.vehicle_type || 'Commercial Truck',
      origin: b.origin,
      destination: b.destination,
      tripStartDate: b.trip_start_date || undefined,
      expectedReturnDate: b.expected_return_date || undefined,
      distanceKm: Number(b.estimated_km || 0),
      driverId: b.driver_id || '',
      driverName: drv?.name || 'Unassigned',
      driverPhone: drv?.mobile || '—',
      dispatchPhone: user.phone || '+91 44 2681 9400',
      eta: b.pickup_eta ? formatTimeShort(b.pickup_eta) : 'Scheduled',
      status: tripStatus,
      driverStep,
      cargoSummary: 'Commercial Freight Dispatch',
      consignee: b.customer_name,
      gstin: b.customer_gstin || '',
      baseFreight,
      fastagToll,
      gstType,
      gstAmount,
      totalPayable: subtotal + gstAmount,
      advancePaid: Number(b.advance_paid || 0),
      driverBatta: Number(b.driver_batta || 0),
      battaStatus: 'Pending',
      telemetryNote: `Status: ${driverStep} · ${b.origin} → ${b.destination}`,
      nextPickup: `${b.destination} Depot`,
    };
  });

  const dutyLogs: DutyLog[] = (dutyRes.data || []).map((dl) => ({
    id: dl.id,
    company_id: dl.company_id,
    driverId: dl.driver_id,
    vehicleReg: vehicleById.get(dl.vehicle_id)?.reg_number || 'Vehicle',
    startKm: Number(dl.start_odometer),
    endKm: Number(dl.end_odometer ?? dl.start_odometer),
    loggedAt: formatDateShort(dl.logged_at),
    status: dl.verification_status === 'verified' ? 'Completed' : 'On Duty',
  }));

  const fuelLogs: FuelLog[] = (fuelRes.data || []).map((fl) => ({
    id: fl.id,
    company_id: fl.company_id,
    driverId: fl.driver_id,
    vehicleReg: vehicleById.get(fl.vehicle_id)?.reg_number || 'Vehicle',
    liters: Number(fl.liters),
    fuelCost: Number(fl.cost),
    odometerKm: fl.odometer_at_fill ? Number(fl.odometer_at_fill) : undefined,
    stationName: fl.station_name || undefined,
    receiptPhotoUrl: fl.receipt_url || undefined,
    distanceCovered: Math.round(Number(fl.liters) * Number(fl.computed_mileage || 3.2)),
    efficiencyKmPerL: Number(fl.computed_mileage || 0),
    loggedAt: `${formatDateShort(fl.filled_at)}${fl.station_name ? ` · ${fl.station_name}` : ''}`,
  }));

  const invoices: GstInvoice[] = (invRes.data || []).map((inv) => {
    const cgst = Number(inv.cgst || 0);
    const sgst = Number(inv.sgst || 0);
    const igst = Number(inv.igst || 0);
    return {
      id: inv.id,
      company_id: inv.company_id,
      invoiceNumber: inv.invoice_number,
      customer: 'Consignee',
      gstin: company.gstin,
      freightPlusToll: Number(inv.subtotal || 0),
      gstType: igst > 0 ? 'inter' : 'intra',
      cgst,
      sgst,
      igst,
      total: Number(inv.total_amount || 0),
      paidAmount: Number(
        inv.paid_amount ??
          (inv.payment_status === 'paid' ? inv.total_amount || 0 : 0)
      ),
      status: mapInvoiceStatusFromDb(inv.payment_status),
      issuedDate: formatDateShort(inv.issued_at),
    };
  });

  // Enrich invoices with booking consignee & gstin when linked
  const bookingById = new Map<string, BookingTrip>();
  trips.forEach((t) => bookingById.set(t.id, t));
  (invRes.data || []).forEach((raw, idx) => {
    if (raw.booking_id && bookingById.has(raw.booking_id)) {
      const b = bookingById.get(raw.booking_id)!;
      invoices[idx].customer = b.consignee;
      invoices[idx].gstin = b.gstin || '—';
    }
  });

  const dbIntMap = new Map<string, any>();
  (intRes.data || []).forEach((item) => dbIntMap.set(item.provider, item));

  const integrations: IntegrationItem[] = DEFAULT_INTEGRATION_PROVIDERS.map((def) => {
    const row = dbIntMap.get(def.provider);
    return {
      id: row?.id || def.provider,
      company_id: user.company_id,
      name: def.provider,
      description: def.description,
      enabled: Boolean(row?.is_enabled),
      lastSynced: row?.is_enabled ? 'Connected' : 'Paused',
      endpointHint: def.endpointHint,
    };
  });

  const expiryAlerts = buildExpiryAlerts(
    user.company_id,
    vehicles,
    drivers,
    company.fc_alert_days
  );

  const hubs: HubItem[] = (hubsRes.data || []).map((h) => ({
    id: h.id,
    company_id: h.company_id,
    name: h.name,
    city: h.city,
    address: h.address || '',
  }));

  return {
    company,
    officeAccounts: [],
    trips,
    selectedBookingId: trips[0]?.id || '',
    leads,
    vehicles,
    drivers,
    attendance,
    dutyLogs,
    fuelLogs,
    invoices,
    integrations,
    hubs,
    expiryAlerts,
    activeDriverId: drivers[0]?.id || '',
  };
}

// ==================== MUTATIONS ====================

export async function createLeadDb(
  companyId: string,
  payload: Omit<LeadItem, 'id' | 'company_id'>
): Promise<LeadItem> {
  const client = requireSupabase();
  const [origin, destination] = payload.route.split('→').map((s) => s.trim());
  const { data, error } = await client
    .from('leads')
    .insert({
      company_id: companyId,
      customer_name: payload.company,
      phone: payload.phone,
      source: payload.source,
      origin: origin || null,
      destination: destination || null,
      estimated_value: payload.estimatedValue,
      stage: mapStageToDb(payload.stage),
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to create lead.');
  return {
    id: data.id,
    company_id: data.company_id,
    source: data.source || 'Direct',
    company: data.customer_name,
    route: payload.route,
    estimatedValue: Number(data.estimated_value || 0),
    stage: mapStageFromDb(data.stage),
    contactPerson: data.customer_name,
    phone: data.phone,
  };
}

export async function updateLeadStageDb(
  companyId: string,
  leadId: string,
  nextStage: LeadStage
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('leads')
    .update({ stage: mapStageToDb(nextStage) })
    .eq('id', leadId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
}

export async function createBookingWithInvoiceDb(
  companyId: string,
  invoicePrefix: string,
  existingCount: { trips: number; invoices: number },
  payload: {
    origin: string;
    destination: string;
    tripStartDate: string;
    expectedReturnDate: string;
    estimatedKm: number;
    vehicleReg: string;
    vehicleType: string;
    driverId: string;
    driverName: string;
    driverPhone: string;
    consignee: string;
    gstin: string;
    baseFreight: number;
    fastagToll: number;
    advancePaid: number;
    driverBatta: number;
    gstType: 'intra' | 'inter';
  },
  taxConfig?: {
    cgst_enabled?: boolean;
    cgst_rate?: number;
    sgst_enabled?: boolean;
    sgst_rate?: number;
    igst_enabled?: boolean;
    igst_rate?: number;
  }
): Promise<{ trip: BookingTrip; invoice: GstInvoice }> {
  const client = requireSupabase();

  // Resolve vehicle_id
  const { data: vehRow } = await client
    .from('vehicles')
    .select('id')
    .eq('company_id', companyId)
    .eq('reg_number', payload.vehicleReg)
    .limit(1)
    .maybeSingle();

  const subtotal = payload.baseFreight + payload.fastagToll;
  const cgstRate =
    (taxConfig?.cgst_enabled ?? true) ? (taxConfig?.cgst_rate ?? 6) : 0;
  const sgstRate =
    (taxConfig?.sgst_enabled ?? true) ? (taxConfig?.sgst_rate ?? 6) : 0;
  const igstRate =
    (taxConfig?.igst_enabled ?? true) ? (taxConfig?.igst_rate ?? 12) : 0;

  const cgst =
    payload.gstType === 'intra' ? Math.round((subtotal * cgstRate) / 100) : 0;
  const sgst =
    payload.gstType === 'intra' ? Math.round((subtotal * sgstRate) / 100) : 0;
  const igst =
    payload.gstType === 'inter' ? Math.round((subtotal * igstRate) / 100) : 0;
  const gstAmount = cgst + sgst + igst;
  const totalPayable = subtotal + gstAmount;
  const advancePaid = Math.min(totalPayable, Math.max(0, payload.advancePaid || 0));
  const driverBatta = Math.max(0, payload.driverBatta || 0);
  const bookingCode = `BK-${new Date().getFullYear()}-${String(1001 + existingCount.trips)}`;

  const { data: bkg, error: bkgErr } = await client
    .from('bookings')
    .insert({
      company_id: companyId,
      booking_code: bookingCode,
      customer_name: payload.consignee,
      customer_gstin: payload.gstin || null,
      origin: payload.origin,
      destination: payload.destination,
      trip_start_date: payload.tripStartDate || new Date().toISOString().slice(0, 10),
      expected_return_date: payload.expectedReturnDate || null,
      estimated_km: Math.max(0, payload.estimatedKm || 0),
      vehicle_id: vehRow?.id || null,
      driver_id: payload.driverId || null,
      freight_amount: payload.baseFreight,
      toll_amount: payload.fastagToll,
      driver_batta: driverBatta,
      advance_paid: advancePaid,
      dispatch_status: 'loading',
    })
    .select('*')
    .single();

  if (bkgErr || !bkg) {
    throw new Error(bkgErr?.message || 'Failed to create booking.');
  }

  const invoiceNumber = `${invoicePrefix}${401 + existingCount.invoices}`;

  const { data: inv, error: invErr } = await client
    .from('invoices')
    .insert({
      company_id: companyId,
      booking_id: bkg.id,
      invoice_number: invoiceNumber,
      subtotal,
      cgst,
      sgst,
      igst,
      total_amount: totalPayable,
      payment_status: 'partial',
    })
    .select('*')
    .single();

  if (invErr || !inv) {
    throw new Error(invErr?.message || 'Booking created, but failed to generate invoice.');
  }

  const trip: BookingTrip = {
    id: bkg.id,
    company_id: companyId,
    bookingCode: bkg.booking_code,
    vehicleReg: payload.vehicleReg,
    vehicleType: payload.vehicleType,
    origin: payload.origin,
    destination: payload.destination,
    tripStartDate: bkg.trip_start_date || payload.tripStartDate,
    expectedReturnDate: bkg.expected_return_date || payload.expectedReturnDate,
    distanceKm: Math.max(0, payload.estimatedKm || 0),
    driverId: payload.driverId,
    driverName: payload.driverName,
    driverPhone: payload.driverPhone,
    dispatchPhone: '+91 44 2681 9400',
    eta: 'Scheduled',
    status: 'Loading at Dock 3',
    driverStep: 'Loading',
    cargoSummary: 'Commercial Freight Dispatch',
    consignee: payload.consignee,
    gstin: payload.gstin,
    baseFreight: payload.baseFreight,
    fastagToll: payload.fastagToll,
    gstType: payload.gstType,
    gstAmount,
    totalPayable,
    advancePaid,
    driverBatta,
    battaStatus: 'Pending',
    telemetryNote: `Loading at ${payload.origin}`,
    nextPickup: payload.destination,
  };

  const invoice: GstInvoice = {
    id: inv.id,
    company_id: companyId,
    invoiceNumber: inv.invoice_number,
    customer: payload.consignee,
    gstin: payload.gstin || '—',
    freightPlusToll: subtotal,
    gstType: payload.gstType,
    cgst,
    sgst,
    igst,
    total: totalPayable,
    paidAmount: 0,
    status: 'Pending',
    issuedDate: formatDateShort(inv.issued_at),
  };

  return { trip, invoice };
}

export async function updateBookingStatusDb(
  companyId: string,
  bookingId: string,
  dispatchStatus: 'assigned' | 'en_route' | 'reached' | 'loading' | 'in_transit' | 'delivered'
): Promise<void> {
  const client = requireSupabase();
  const { data: updated, error } = await client
    .from('bookings')
    .update({ dispatch_status: dispatchStatus })
    .eq('id', bookingId)
    .eq('company_id', companyId)
    .select('vehicle_id')
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (updated?.vehicle_id) {
    await client
      .from('vehicles')
      .update({ status: dispatchStatus === 'delivered' ? 'idle' : 'on_trip' })
      .eq('id', updated.vehicle_id)
      .eq('company_id', companyId);
  }
}

export async function recordBookingAdvanceDb(
  companyId: string,
  bookingId: string,
  nextAdvancePaid: number
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('bookings')
    .update({ advance_paid: nextAdvancePaid })
    .eq('id', bookingId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
}

export async function createVehicleDb(
  companyId: string,
  payload: {
    regNumber: string;
    type: string;
    assignedDriver: string;
    fcExpiry: string;
    permitExpiry: string;
    insuranceExpiry: string;
  }
): Promise<Vehicle> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('vehicles')
    .insert({
      company_id: companyId,
      reg_number: payload.regNumber.trim().toUpperCase(),
      vehicle_type: payload.type.trim(),
      fc_expiry: payload.fcExpiry || null,
      permit_expiry: payload.permitExpiry || null,
      insurance_expiry: payload.insuranceExpiry || null,
      status: 'active',
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to register vehicle.');
  return {
    id: data.id,
    company_id: data.company_id,
    regNumber: data.reg_number,
    type: data.vehicle_type,
    assignedDriver: payload.assignedDriver || 'Unassigned',
    complianceNote: `FC valid till ${payload.fcExpiry || 'TBD'}`,
    fcExpiry: data.fc_expiry || '',
    permitExpiry: data.permit_expiry || '',
    insuranceExpiry: data.insurance_expiry || '',
    status: 'Active',
  };
}

export async function renewVehicleDocDb(
  companyId: string,
  vehicleId: string
): Promise<{ fcExpiry: string; permitExpiry: string }> {
  const client = requireSupabase();
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const nextIso = nextYear.toISOString().slice(0, 10);

  const { error } = await client
    .from('vehicles')
    .update({
      fc_expiry: nextIso,
      permit_expiry: nextIso,
      status: 'active',
    })
    .eq('id', vehicleId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
  return { fcExpiry: nextIso, permitExpiry: nextIso };
}

async function getAccessToken(): Promise<string> {
  const client = requireSupabase();
  const { data } = await client.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Authentication session expired. Please sign in again.');
  return token;
}

export async function createDriverViaAdminApi(payload: {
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
}): Promise<{ driver: Driver; credentials: GeneratedCredentialsPayload }> {
  const token = await getAccessToken();
  const res = await fetch('/api/drivers/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Failed to create driver account.');
  }

  const row = body.driver;
  const driver: Driver = {
    id: row.id,
    company_id: row.company_id,
    role: 'driver',
    name: row.full_name,
    mobile: row.phone,
    email: payload.email,
    licenseNumber: row.license_number,
    licenseExpiry: row.license_expiry || '',
    bankDetails: payload.bankDetails,
    salaryPackage: payload.salaryPackage,
    assignedVehicle: body.assignedVehicleReg || payload.assignedVehicle,
    corridorOrHub: payload.corridorOrHub,
    complianceStatus: 'HMV Valid',
    username: row.username,
    tempPassword: body.credentials.tempPassword,
    accountStatus: 'Active',
  };

  return { driver, credentials: body.credentials };
}

export async function resetDriverPasswordViaAdminApi(
  driverId: string
): Promise<GeneratedCredentialsPayload> {
  const token = await getAccessToken();
  const res = await fetch('/api/drivers/reset-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ driverId }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Failed to reset driver password.');
  }
  return body.credentials;
}

export async function toggleDriverStatusViaAdminApi(
  driverId: string
): Promise<AccountStatus> {
  const token = await getAccessToken();
  const res = await fetch('/api/drivers/toggle-status', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ driverId }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Failed to update driver login status.');
  }
  return body.accountStatus as AccountStatus;
}

export async function upsertDriverAttendanceDb(
  companyId: string,
  driverId: string,
  status: AttendanceStatus,
  action?: 'in' | 'out',
  dateIso?: string
): Promise<AttendanceRecord> {
  const client = requireSupabase();
  const targetDate = dateIso || new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();

  const payload: Record<string, any> = {
    company_id: companyId,
    driver_id: driverId,
    date: targetDate,
    status: mapAttendanceToDb(status),
  };

  if (action === 'in') {
    payload.check_in_at = nowIso;
    payload.check_out_at = null;
  } else if (action === 'out') {
    payload.check_out_at = nowIso;
  } else if (status === 'Present' || status === 'On Trip') {
    payload.check_in_at = nowIso;
  }

  const { data, error } = await client
    .from('driver_attendance')
    .upsert(payload, { onConflict: 'company_id,driver_id,date' })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to save attendance.');

  return {
    id: data.id,
    company_id: data.company_id,
    driverId: data.driver_id,
    driverName: '',
    date: data.date,
    checkIn: formatTimeShort(data.check_in_at),
    checkOut: formatTimeShort(data.check_out_at),
    shift: 'Morning Shift',
    status: mapAttendanceFromDb(data.status),
  };
}

export async function insertDutyLogDb(
  companyId: string,
  payload: {
    driverId: string;
    vehicleReg: string;
    startKm: number;
    endKm: number;
    markCompleted?: boolean;
  }
): Promise<DutyLog> {
  const client = requireSupabase();
  const { data: vehRow } = await client
    .from('vehicles')
    .select('id')
    .eq('company_id', companyId)
    .eq('reg_number', payload.vehicleReg)
    .limit(1)
    .maybeSingle();

  if (!vehRow?.id) {
    throw new Error(`Vehicle ${payload.vehicleReg} not found in workspace.`);
  }

  const validEnd = Math.max(payload.startKm, payload.endKm);
  const { data, error } = await client
    .from('duty_logs')
    .insert({
      company_id: companyId,
      vehicle_id: vehRow.id,
      driver_id: payload.driverId,
      start_odometer: payload.startKm,
      end_odometer: validEnd,
      verification_status: payload.markCompleted ? 'verified' : 'pending',
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to save odometer log.');

  return {
    id: data.id,
    company_id: data.company_id,
    driverId: data.driver_id,
    vehicleReg: payload.vehicleReg,
    startKm: Number(data.start_odometer),
    endKm: Number(data.end_odometer ?? data.start_odometer),
    loggedAt: formatDateShort(data.logged_at),
    status: data.verification_status === 'verified' ? 'Completed' : 'On Duty',
  };
}

export async function insertFuelLogDb(
  companyId: string,
  minMileage: number,
  payload: {
    driverId: string;
    vehicleReg: string;
    liters: number;
    fuelCost: number;
    distanceCovered: number;
    odometerKm?: number;
    stationName?: string;
    receiptPhotoUrl?: string;
  }
): Promise<FuelLog> {
  const client = requireSupabase();
  const { data: vehRow } = await client
    .from('vehicles')
    .select('id, target_mileage_kmpl')
    .eq('company_id', companyId)
    .eq('reg_number', payload.vehicleReg)
    .limit(1)
    .maybeSingle();

  if (!vehRow?.id) {
    throw new Error(`Vehicle ${payload.vehicleReg} not found in workspace.`);
  }

  const efficiency = Number((payload.distanceCovered / Math.max(1, payload.liters)).toFixed(2));
  const threshold = Number(vehRow.target_mileage_kmpl || minMileage || 3.2);
  const lowMileageFlag = efficiency < threshold;

  const { data, error } = await client
    .from('fuel_logs')
    .insert({
      company_id: companyId,
      vehicle_id: vehRow.id,
      driver_id: payload.driverId,
      liters: payload.liters,
      cost: payload.fuelCost,
      odometer_at_fill: payload.odometerKm ?? null,
      computed_mileage: efficiency,
      low_mileage_flag: lowMileageFlag,
      station_name: payload.stationName || null,
      receipt_url: payload.receiptPhotoUrl || null,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to save fuel log.');

  return {
    id: data.id,
    company_id: data.company_id,
    driverId: data.driver_id,
    vehicleReg: payload.vehicleReg,
    liters: Number(data.liters),
    fuelCost: Number(data.cost),
    odometerKm: data.odometer_at_fill ? Number(data.odometer_at_fill) : undefined,
    stationName: data.station_name || undefined,
    receiptPhotoUrl: data.receipt_url || undefined,
    distanceCovered: payload.distanceCovered,
    efficiencyKmPerL: efficiency,
    loggedAt: `${formatDateShort(data.filled_at)}${data.station_name ? ` · ${data.station_name}` : ''}`,
  };
}

export async function markInvoicePaidDb(companyId: string, invoiceId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('invoices')
    .update({ payment_status: 'paid' })
    .eq('id', invoiceId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
}

export async function recordInvoicePaymentDb(
  companyId: string,
  invoiceId: string,
  nextPaidAmount: number,
  totalAmount: number
): Promise<{ paidAmount: number; status: InvoiceStatus }> {
  const client = requireSupabase();
  const clampedPaid = Math.min(totalAmount, Math.max(0, nextPaidAmount));
  const nextDbStatus = clampedPaid >= totalAmount ? 'paid' : 'partial';

  const { error } = await client
    .from('invoices')
    .update({
      paid_amount: clampedPaid,
      payment_status: nextDbStatus,
    })
    .eq('id', invoiceId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
  return {
    paidAmount: clampedPaid,
    status: nextDbStatus === 'paid' ? 'Paid' : 'Pending',
  };
}

export async function createHubDb(
  companyId: string,
  payload: { name: string; city: string; address?: string }
): Promise<HubItem> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('hubs')
    .insert({
      company_id: companyId,
      name: payload.name.trim(),
      city: payload.city.trim(),
      address: payload.address?.trim() || null,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to add hub.');
  return {
    id: data.id,
    company_id: data.company_id,
    name: data.name,
    city: data.city,
    address: data.address || '',
  };
}

export async function deleteHubDb(companyId: string, hubId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('hubs')
    .delete()
    .eq('id', hubId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);
}

export async function toggleIntegrationDb(
  companyId: string,
  provider: string,
  nextEnabled: boolean
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('integrations')
    .upsert(
      {
        company_id: companyId,
        provider,
        is_enabled: nextEnabled,
      },
      { onConflict: 'company_id,provider' }
    );

  if (error) throw new Error(error.message);
}

export async function updateCompanySettingsDb(updated: CompanyWorkspace): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('companies')
    .update({
      name: updated.name,
      address: updated.hub_city,
      gstin: updated.gstin || null,
      state_code: updated.state_code || null,
      invoice_prefix: updated.invoice_prefix,
      expiry_alert_days: updated.fc_alert_days,
      tax_config: {
        cgst_enabled: updated.cgst_enabled ?? true,
        cgst_rate: updated.cgst_rate ?? 6,
        cgst_code: updated.cgst_code ?? '996511',
        sgst_enabled: updated.sgst_enabled ?? true,
        sgst_rate: updated.sgst_rate ?? 6,
        sgst_code: updated.sgst_code ?? '996511',
        igst_enabled: updated.igst_enabled ?? true,
        igst_rate: updated.igst_rate ?? 12,
        igst_code: updated.igst_code ?? '996511',
      },
    })
    .eq('id', updated.company_id);

  if (error) throw new Error(error.message);
}

export async function updateDriverDb(
  companyId: string,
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
): Promise<{
  assignedVehicleReg: string;
  salaryPackage: string;
}> {
  const client = requireSupabase();

  let assignedVehicleId: string | null = null;
  if (payload.assignedVehicleReg) {
    const { data: vehRow } = await client
      .from('vehicles')
      .select('id')
      .eq('company_id', companyId)
      .eq('reg_number', payload.assignedVehicleReg)
      .limit(1)
      .maybeSingle();
    assignedVehicleId = vehRow?.id || null;
  }

  const isTripBased = payload.salaryType === 'trip_based';
  const salaryLabel = isTripBased
    ? 'Load (Trip) Based'
    : `₹${Math.max(0, payload.baseSalary).toLocaleString('en-IN')}/mo`;

  const { error } = await client
    .from('drivers')
    .update({
      full_name: payload.name.trim(),
      phone: payload.mobile.trim(),
      license_number: payload.licenseNumber.trim(),
      license_expiry: payload.licenseExpiry || null,
      salary_type: salaryLabel,
      base_salary: isTripBased ? 0 : Math.max(0, payload.baseSalary),
      assigned_vehicle_id: assignedVehicleId,
    })
    .eq('id', driverId)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);

  return {
    assignedVehicleReg: payload.assignedVehicleReg || 'Unassigned',
    salaryPackage: salaryLabel,
  };
}
