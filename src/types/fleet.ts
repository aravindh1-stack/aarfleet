export type AppMode = 'office' | 'driver';

export type ViewId =
  | 'office-dashboard'
  | 'leads'
  | 'bookings-trips'
  | 'fleet-management'
  | 'drivers-attendance'
  | 'logs-billing'
  | 'reports-analytics'
  | 'integrations';

export type BookingTab = 'create' | 'next' | 'details';
export type DriverTab = 'directory' | 'attendance' | 'add';
export type LogsTab = 'duty' | 'fuel' | 'billing';

export type LeadStage = 'New' | 'Contacted' | 'Quoted' | 'Converted';

export interface LeadItem {
  id: string;
  source: string;
  company: string;
  route: string;
  estimatedValue: number;
  stage: LeadStage;
  contactPerson: string;
  phone: string;
}

export type TripStatus =
  | 'On Time'
  | 'Toll Delay'
  | 'Delivered'
  | 'Breakdown'
  | 'Dispatched'
  | 'Loading at Dock 3';

export interface BookingTrip {
  id: string;
  bookingCode: string;
  vehicleReg: string;
  vehicleType: string;
  origin: string;
  destination: string;
  distanceKm: number;
  driverName: string;
  eta: string;
  status: TripStatus;
  consignee: string;
  gstin: string;
  baseFreight: number;
  fastagToll: number;
  gstType: 'intra' | 'inter';
  gstAmount: number;
  totalPayable: number;
  advancePaid: number;
  driverBatta: number;
  telemetryNote: string;
  nextPickup: string;
}

export type VehicleStatus = 'Active' | 'Expiring' | 'Grounded';

export interface Vehicle {
  id: string;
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
  name: string;
  mobile: string;
  licenseNumber: string;
  licenseExpiry: string;
  bankDetails: string;
  salaryPackage: string;
  assignedVehicle: string;
  corridorOrHub: string;
  complianceStatus: DriverComplianceStatus;
  daysToExpiry?: number;
}

export type AttendanceStatus = 'On Trip' | 'Present' | 'Leave' | 'Absent';

export interface AttendanceRecord {
  id: string;
  driverName: string;
  checkIn: string;
  checkOut: string;
  shift: string;
  status: AttendanceStatus;
}

export interface DutyLog {
  id: string;
  vehicleReg: string;
  startKm: number;
  endKm: number;
  status: 'On Duty' | 'Completed';
}

export interface FuelLog {
  id: string;
  vehicleReg: string;
  liters: number;
  fuelCost: number;
  distanceCovered: number;
  efficiencyKmPerL: number;
  loggedAt: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';

export interface GstInvoice {
  id: string;
  invoiceNumber: string;
  customer: string;
  gstin: string;
  freightPlusToll: number;
  gstType: 'intra' | 'inter';
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  status: InvoiceStatus;
  issuedDate: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  lastSynced: string;
  endpointHint: string;
}

export interface ExpiryAlert {
  id: string;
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
  | { type: 'integration-config'; integrationId: string };

export interface FleetAppState {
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
  expiryAlerts: ExpiryAlert[];
  activeDriverId: string;
}
