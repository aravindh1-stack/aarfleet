export type UserRole = 'admin' | 'dispatcher' | 'accountant' | 'driver' | 'platform_admin';

export type OnboardingApprovalStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'info_requested';

export interface CompanyOnboardingRequest {
  id: string;
  owner_user_id: string;
  legal_name: string;
  trade_name?: string;
  owner_name: string;
  contact_email: string;
  contact_phone: string;
  city: string;
  state_name: string;
  state_code?: string;
  gstin?: string;
  fleet_size: number;
  approval_status: OnboardingApprovalStatus;
  review_note?: string;
  company_id?: string;
  created_at: string;
}

export type SuperAdminRoute =
  | '/super-admin/dashboard'
  | '/super-admin/approvals'
  | '/super-admin/tenants'
  | '/super-admin/audit';

export interface SuperAdminDashboardKpis {
  totalAgencies: number;
  pendingApprovals: number;
  activeVehicles: number;
  totalDrivers: number;
  bookingsThisMonth: number;
  suspendedTenants: number;
}

export interface SuperAdminTenantItem {
  id: string;
  name: string;
  gstin: string;
  address: string;
  state_code: string;
  plan_tier: 'starter' | 'growth' | 'enterprise';
  status: 'active' | 'suspended';
  created_at: string;
  vehiclesCount: number;
  driversCount: number;
  bookingsCount: number;
  invoicesCount: number;
  lastActivityAt: string;
}

export interface SuperAdminTenantSnapshot {
  company: {
    id: string;
    name: string;
    gstin: string | null;
    address: string | null;
    state_code: string | null;
    plan_tier: string;
    status: string;
    created_at: string;
  };
  recentTrips: Array<{
    id: string;
    booking_code: string;
    customer_name: string;
    origin: string;
    destination: string;
    dispatch_status: string;
    freight_amount: number;
    created_at: string;
  }>;
  drivers: Array<{
    id: string;
    username: string;
    full_name: string;
    phone: string;
    account_status: string;
    license_expiry: string | null;
  }>;
  expiryAlerts: Array<{ subject: string; doc: string; expiry: string }>;
  auditLogs: PlatformAuditLog[];
}

export interface PlatformAuditLog {
  id: string;
  actor_user_id: string | null;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  target_label: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export type AuthContext =
  | { status: 'unauthenticated' }
  | { status: 'platform_admin'; user: AuthUser }
  | { status: 'workspace_member'; user: AuthUser }
  | { status: 'pending_approval'; request: CompanyOnboardingRequest; email: string }
  | { status: 'suspended'; companyName: string }
  | { status: 'unassigned'; email: string; fullName: string };

export type AccountStatus = 'Active' | 'Blocked';

export interface CompanyWorkspace {
  company_id: string;
  name: string;
  hub_city: string;
  gstin: string;
  state_code: string;
  invoice_prefix: string;
  fc_alert_days: number;
  permit_alert_days: number;
  min_mileage_km_l: number;
  cgst_enabled?: boolean;
  cgst_rate?: number;
  cgst_code?: string;
  sgst_enabled?: boolean;
  sgst_rate?: number;
  sgst_code?: string;
  igst_enabled?: boolean;
  igst_rate?: number;
  igst_code?: string;
}

export interface AuthUser {
  id: string;
  company_id: string;
  role: UserRole;
  name: string;
  username: string;
  phone: string;
  email: string;
  title: string;
  driver_id?: string;
}

export interface OfficeAccountRecord extends AuthUser {
  password: string;
  account_status: AccountStatus;
}

export type OfficeViewId =
  | 'office-dashboard'
  | 'leads'
  | 'bookings-trips'
  | 'fleet-management'
  | 'drivers-attendance'
  | 'logs-billing'
  | 'reports-analytics'
  | 'hubs'
  | 'integrations-settings';

export type BookingTab = 'create' | 'next' | 'details';
export type DriverTab = 'directory' | 'add' | 'attendance';
export type LogsTab = 'duty' | 'fuel' | 'billing';
export type IntegrationsSettingsTab = 'integrations' | 'settings';

export type DriverPortalRoute =
  | '/driver/home'
  | '/driver/trips'
  | '/driver/odometer'
  | '/driver/fuel'
  | '/driver/bills';

export type LeadStage = 'New' | 'Contacted' | 'Quoted' | 'Converted';

export interface LeadItem {
  id: string;
  company_id: string;
  source: string;
  company: string;
  route: string;
  estimatedValue: number;
  stage: LeadStage;
  contactPerson: string;
  phone: string;
}

export type DriverTripStep =
  | 'Accepted'
  | 'En Route'
  | 'Reached'
  | 'Loading'
  | 'Delivered';

export type TripStatus =
  | 'On Time'
  | 'Toll Delay'
  | 'Delivered'
  | 'Breakdown'
  | 'Dispatched'
  | 'Loading at Dock 3';

export interface BookingTrip {
  id: string;
  company_id: string;
  bookingCode: string;
  vehicleReg: string;
  vehicleType: string;
  origin: string;
  destination: string;
  tripStartDate?: string;
  expectedReturnDate?: string;
  distanceKm: number;
  driverId: string;
  driverName: string;
  driverPhone: string;
  dispatchPhone: string;
  eta: string;
  status: TripStatus;
  driverStep: DriverTripStep;
  cargoSummary: string;
  consignee: string;
  gstin: string;
  baseFreight: number;
  fastagToll: number;
  gstType: 'intra' | 'inter';
  gstAmount: number;
  totalPayable: number;
  advancePaid: number;
  driverBatta: number;
  battaStatus: 'Pending' | 'Approved' | 'Settled';
  telemetryNote: string;
  nextPickup: string;
}

export type VehicleStatus = 'Active' | 'Expiring' | 'Grounded';

export interface Vehicle {
  id: string;
  company_id: string;
  regNumber: string;
  type: string;
  assignedDriver: string;
  complianceNote: string;
  fcExpiry: string;
  permitExpiry: string;
  insuranceExpiry: string;
  status: VehicleStatus;
}

export type DriverComplianceStatus = 'HMV Valid' | 'Expiring Soon';

export interface Driver {
  id: string;
  company_id: string;
  role: 'driver';
  name: string;
  mobile: string;
  email: string;
  licenseNumber: string;
  licenseExpiry: string;
  bankDetails: string;
  salaryPackage: string;
  assignedVehicle: string;
  corridorOrHub: string;
  complianceStatus: DriverComplianceStatus;
  daysToExpiry?: number;
  username: string;
  tempPassword: string;
  accountStatus: AccountStatus;
}

export type AttendanceStatus = 'On Trip' | 'Present' | 'Leave' | 'Absent';

export interface AttendanceRecord {
  id: string;
  company_id: string;
  driverId: string;
  driverName: string;
  date?: string;
  checkIn: string;
  checkOut: string;
  shift: string;
  status: AttendanceStatus;
}

export interface DutyLog {
  id: string;
  company_id: string;
  driverId?: string;
  vehicleReg: string;
  startKm: number;
  endKm: number;
  photoDataUrl?: string;
  loggedAt?: string;
  status: 'On Duty' | 'Completed';
}

export interface FuelLog {
  id: string;
  company_id: string;
  driverId?: string;
  vehicleReg: string;
  liters: number;
  fuelCost: number;
  odometerKm?: number;
  stationName?: string;
  receiptPhotoUrl?: string;
  distanceCovered: number;
  efficiencyKmPerL: number;
  loggedAt: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';

export interface GstInvoice {
  id: string;
  company_id: string;
  invoiceNumber: string;
  customer: string;
  gstin: string;
  freightPlusToll: number;
  gstType: 'intra' | 'inter';
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  paidAmount?: number;
  status: InvoiceStatus;
  issuedDate: string;
}

export interface HubItem {
  id: string;
  company_id: string;
  name: string;
  city: string;
  address?: string;
}

export interface IntegrationItem {
  id: string;
  company_id: string;
  name: string;
  description: string;
  enabled: boolean;
  lastSynced: string;
  endpointHint: string;
}

export interface ExpiryAlert {
  id: string;
  company_id: string;
  subject: string;
  documentName: string;
  urgencyLabel: string;
  severity: 'error' | 'warning';
  isDriver?: boolean;
}

export interface MonthlyRevenueMetric {
  month: string;
  revenueLakhs: number;
  fuelLakhs: number;
  revenuePct: number;
  fuelPct: number;
}

export interface RouteUtilization {
  route: string;
  utilizationPct: number;
  activeUnits: number;
}

export interface GeneratedCredentialsPayload {
  driverId: string;
  driverName: string;
  mobile: string;
  assignedVehicle: string;
  username: string;
  tempPassword: string;
  companyName: string;
  isReset?: boolean;
}

export type BottomSheetState =
  | { type: 'closed' }
  | { type: 'trip-detail'; tripId: string }
  | { type: 'invoice-preview'; invoiceId: string }
  | { type: 'fuel-entry'; defaultVehicle?: string }
  | { type: 'odometer-update'; tripId?: string; vehicleReg?: string }
  | { type: 'add-lead' }
  | { type: 'add-vehicle' }
  | { type: 'vehicle-detail'; vehicleId: string }
  | { type: 'expiry-action'; alertId: string }
  | { type: 'integration-config'; integrationId: string }
  | { type: 'driver-credentials'; credentials: GeneratedCredentialsPayload };

export interface FleetAppState {
  company: CompanyWorkspace;
  officeAccounts: OfficeAccountRecord[];
  trips: BookingTrip[];
  selectedBookingId: string;
  leads: LeadItem[];
  vehicles: Vehicle[];
  drivers: Driver[];
  attendance: AttendanceRecord[];
  dutyLogs: DutyLog[];
  fuelLogs: FuelLog[];
  invoices: GstInvoice[];
  integrations: IntegrationItem[];
  hubs: HubItem[];
  expiryAlerts: ExpiryAlert[];
  activeDriverId: string;
}
