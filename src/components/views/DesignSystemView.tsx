import React, { useState } from 'react';
import {
  ArrowLeft,
  Columns2,
  Moon,
  Plus,
  Search,
  Sun,
  Truck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SidePanel,
  Skeleton,
  SkeletonCard,
  SkeletonText,
  Table,
  Toast,
  ToastProvider,
  getStatusBadgeVariant,
  useToast,
  type TableColumn,
} from '../ui';

interface DesignSystemViewProps {
  onNavigateRoute?: (path: string) => void;
}

interface SampleTrip {
  id: string;
  bookingCode: string;
  vehicle: string;
  route: string;
  driver: string;
  freight: string;
  status: string;
}

const SAMPLE_TRIPS: SampleTrip[] = [
  {
    id: '1',
    bookingCode: 'AF-2410',
    vehicle: 'TN 11 BC 4092',
    route: 'Chennai → Madurai',
    driver: 'Karthik M.',
    freight: '₹38,500',
    status: 'On Time',
  },
  {
    id: '2',
    bookingCode: 'AF-2411',
    vehicle: 'TN 09 DK 8814',
    route: 'Coimbatore → Salem',
    driver: 'Suresh K.',
    freight: '₹22,000',
    status: 'Toll Delay',
  },
  {
    id: '3',
    bookingCode: 'AF-2412',
    vehicle: 'TN 45 AB 1190',
    route: 'Trichy → Hosur',
    driver: 'Prakash R.',
    freight: '₹44,200',
    status: 'Dispatched',
  },
  {
    id: '4',
    bookingCode: 'AF-2413',
    vehicle: 'TN 01 GH 5521',
    route: 'Chennai → Bengaluru',
    driver: 'Murugan V.',
    freight: '₹51,800',
    status: 'Breakdown',
  },
];

const TRIP_COLUMNS: TableColumn<SampleTrip>[] = [
  {
    id: 'booking',
    header: 'Booking',
    mobilePrimary: true,
    cell: (row) => (
      <div className="flex items-center justify-between md:justify-start gap-2">
        <span className="font-semibold text-neutral-900 dark:text-neutral-50 font-mono text-xs">
          #{row.bookingCode}
        </span>
        <span className="md:hidden">
          <Badge variant={getStatusBadgeVariant(row.status)} size="sm" dot>
            {row.status}
          </Badge>
        </span>
      </div>
    ),
  },
  {
    id: 'vehicle',
    header: 'Vehicle',
    cell: (row) => <span className="font-mono text-xs">{row.vehicle}</span>,
  },
  {
    id: 'route',
    header: 'Corridor',
    cell: (row) => row.route,
  },
  {
    id: 'driver',
    header: 'Driver',
    cell: (row) => row.driver,
  },
  {
    id: 'freight',
    header: 'Freight',
    align: 'right',
    cell: (row) => <span className="tabular-nums font-medium">{row.freight}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    mobileHidden: true,
    cell: (row) => (
      <Badge variant={getStatusBadgeVariant(row.status)} dot>
        {row.status}
      </Badge>
    ),
  },
];

const EMERALD_SWATCHES = [
  { label: '50', cls: 'bg-primary-50' },
  { label: '100', cls: 'bg-primary-100' },
  { label: '200', cls: 'bg-primary-200' },
  { label: '300', cls: 'bg-primary-300' },
  { label: '400', cls: 'bg-primary-400' },
  { label: '500', cls: 'bg-primary-500' },
  { label: '600', cls: 'bg-primary-600' },
  { label: '700', cls: 'bg-primary-700' },
  { label: '800', cls: 'bg-primary-800' },
  { label: '900', cls: 'bg-primary-900' },
  { label: '950', cls: 'bg-primary-950' },
];

const NEUTRAL_SWATCHES = [
  { label: '50', cls: 'bg-neutral-50' },
  { label: '100', cls: 'bg-neutral-100' },
  { label: '200', cls: 'bg-neutral-200' },
  { label: '300', cls: 'bg-neutral-300' },
  { label: '400', cls: 'bg-neutral-400' },
  { label: '500', cls: 'bg-neutral-500' },
  { label: '600', cls: 'bg-neutral-600' },
  { label: '700', cls: 'bg-neutral-700' },
  { label: '800', cls: 'bg-neutral-800' },
  { label: '900', cls: 'bg-neutral-900' },
  { label: '950', cls: 'bg-neutral-950' },
];

const SPACING_TOKENS = [
  { name: '4px', cls: 'w-1' },
  { name: '8px', cls: 'w-2' },
  { name: '12px', cls: 'w-3' },
  { name: '16px', cls: 'w-4' },
  { name: '24px', cls: 'w-6' },
  { name: '32px', cls: 'w-8' },
];

const DOMAIN_STATUS_SAMPLES = [
  'On Time',
  'Delivered',
  'Active',
  'Dispatched',
  'En Route',
  'Toll Delay',
  'Expiring',
  'Pending',
  'Breakdown',
  'Grounded',
  'Blocked',
];

const SectionBlock: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <section className="space-y-4">
    <div>
      <h2 className="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 font-sans">
        {title}
      </h2>
      {description && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 font-sans">
          {description}
        </p>
      )}
    </div>
    {children}
  </section>
);

const ThemeShowcasePanel: React.FC<{ mode: 'light' | 'dark' }> = ({ mode }) => {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tableState, setTableState] = useState<'data' | 'loading' | 'empty'>('data');
  const [selectedCorridor, setSelectedCorridor] = useState('chennai-madurai');

  const isDarkPanel = mode === 'dark';

  return (
    <div className={isDarkPanel ? 'dark' : ''}>
      <div className="rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 p-4 sm:p-6 space-y-8 shadow-soft font-sans">
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-ds bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-primary-600 dark:text-primary-400">
              {isDarkPanel ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </span>
            <div>
              <h3 className="text-sm font-semibold">
                {isDarkPanel ? 'Dark Mode' : 'Light Mode'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Urbanist · 12px radius · 1 soft shadow
              </p>
            </div>
          </div>
          <Badge variant={isDarkPanel ? 'info' : 'primary'} dot>
            {isDarkPanel ? 'dark' : 'light'}
          </Badge>
        </div>

        {/* Tokens */}
        <SectionBlock
          title="Theme Tokens"
          description="Emerald primary, neutral scale, semantic statuses, and 4–32px spacing."
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                Emerald Primary
              </p>
              <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
                {EMERALD_SWATCHES.map((sw) => (
                  <div key={sw.label} className="space-y-1">
                    <div
                      className={`h-8 w-full rounded-md border border-black/5 dark:border-white/10 ${sw.cls}`}
                    />
                    <span className="block text-[10px] text-center text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {sw.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                Neutral Scale
              </p>
              <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
                {NEUTRAL_SWATCHES.map((sw) => (
                  <div key={sw.label} className="space-y-1">
                    <div
                      className={`h-8 w-full rounded-md border border-black/10 dark:border-white/10 ${sw.cls}`}
                    />
                    <span className="block text-[10px] text-center text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {sw.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-ds border border-success-border dark:border-emerald-800/70 bg-success-soft dark:bg-emerald-950/60 p-2.5 text-xs font-semibold text-success-text dark:text-emerald-300">
                Success
              </div>
              <div className="rounded-ds border border-warning-border dark:border-amber-800/70 bg-warning-soft dark:bg-amber-950/60 p-2.5 text-xs font-semibold text-warning-text dark:text-amber-300">
                Warning
              </div>
              <div className="rounded-ds border border-error-border dark:border-red-800/70 bg-error-soft dark:bg-red-950/60 p-2.5 text-xs font-semibold text-error-text dark:text-red-300">
                Error
              </div>
              <div className="rounded-ds border border-info-border dark:border-sky-800/70 bg-info-soft dark:bg-sky-950/60 p-2.5 text-xs font-semibold text-info-text dark:text-sky-300">
                Info
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4 pt-1">
              {SPACING_TOKENS.map((sp) => (
                <div key={sp.name} className="flex flex-col items-center gap-1">
                  <div className={`h-4 rounded-sm bg-primary-500/80 ${sp.cls}`} />
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {sp.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SectionBlock>

        {/* Button */}
        <SectionBlock
          title="Button"
          description="Primary, secondary, destructive variants with 44px minimum height on mobile."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />}>
                Primary Action
              </Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="destructive">Destructive</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm">
                Small
              </Button>
              <Button variant="secondary" size="md" isLoading>
                Saving
              </Button>
              <Button variant="primary" size="lg" disabled>
                Disabled
              </Button>
            </div>
          </div>
        </SectionBlock>

        {/* Input & Select */}
        <SectionBlock
          title="Input & Select"
          description="Accessible labels, helper text, error states, and icon slots."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Vehicle Registration"
              placeholder="TN 11 BC 4092"
              leftIcon={<Truck className="h-4 w-4" />}
              helperText="Enter state code and plate number."
            />
            <Input
              label="Search Trips"
              placeholder="Search booking code..."
              leftIcon={<Search className="h-4 w-4" />}
              error="Minimum 3 characters required."
            />
            <Select
              label="Corridor Route"
              value={selectedCorridor}
              onChange={(e) => setSelectedCorridor(e.target.value)}
              options={[
                { value: 'chennai-madurai', label: 'Chennai → Madurai' },
                { value: 'coimbatore-salem', label: 'Coimbatore → Salem' },
                { value: 'trichy-hosur', label: 'Trichy → Hosur' },
              ]}
              helperText="Used for default GST billing."
            />
            <Select
              label="Assigned Hub"
              placeholder="Select a hub"
              defaultValue=""
              error="Please choose a dispatch hub."
              options={[
                { value: 'chennai', label: 'Chennai Central Hub' },
                { value: 'madurai', label: 'Madurai South Hub' },
              ]}
            />
          </div>
        </SectionBlock>

        {/* Card */}
        <SectionBlock
          title="Card"
          description="12px radius container with single soft elevation shadow."
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Trip #AF-2410 Summary</CardTitle>
                <Badge variant="success" dot>
                  On Time
                </Badge>
              </div>
              <CardDescription>
                Chennai → Madurai · 462 km · 32ft MXL Container
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                    Assigned Driver
                  </span>
                  <span className="font-medium">Karthik M.</span>
                </div>
                <div>
                  <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                    Freight Value
                  </span>
                  <span className="font-semibold tabular-nums">₹38,500</span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="secondary" size="sm">
                View Invoice
              </Button>
              <Button variant="primary" size="sm">
                Track Trip
              </Button>
            </CardFooter>
          </Card>
        </SectionBlock>

        {/* Badge */}
        <SectionBlock
          title="Badge"
          description="Shared status colours mapped directly to AarFleet domain statuses."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">Neutral</Badge>
              <Badge variant="primary" dot>
                Primary
              </Badge>
              <Badge variant="success" dot>
                Success
              </Badge>
              <Badge variant="warning" dot>
                Warning
              </Badge>
              <Badge variant="error" dot>
                Error
              </Badge>
              <Badge variant="info" dot>
                Info
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {DOMAIN_STATUS_SAMPLES.map((status) => (
                <Badge
                  key={status}
                  variant={getStatusBadgeVariant(status)}
                  size="sm"
                  dot
                >
                  {status}
                </Badge>
              ))}
            </div>
          </div>
        </SectionBlock>

        {/* Table */}
        <SectionBlock
          title="Table"
          description="Displays as a structured table on desktop and stacks into cards on mobile."
        >
          <div className="flex flex-wrap gap-2 mb-3">
            <Button
              size="sm"
              variant={tableState === 'data' ? 'primary' : 'secondary'}
              onClick={() => setTableState('data')}
            >
              Loaded
            </Button>
            <Button
              size="sm"
              variant={tableState === 'loading' ? 'primary' : 'secondary'}
              onClick={() => setTableState('loading')}
            >
              Loading
            </Button>
            <Button
              size="sm"
              variant={tableState === 'empty' ? 'primary' : 'secondary'}
              onClick={() => setTableState('empty')}
            >
              Empty
            </Button>
          </div>
          <Table
            caption="Sample fleet trips"
            columns={TRIP_COLUMNS}
            data={tableState === 'empty' ? [] : SAMPLE_TRIPS}
            isLoading={tableState === 'loading'}
            keyExtractor={(row) => row.id}
            emptyState={
              <EmptyState
                title="No trips scheduled"
                description="Create your first booking to see active dispatches here."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setTableState('data')}
                  >
                    Restore sample rows
                  </Button>
                }
              />
            }
          />
        </SectionBlock>

        {/* Modal & SidePanel */}
        <SectionBlock
          title="Modal & SidePanel"
          description="Interactive overlays supporting Escape key close and backdrop dismissal."
        >
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button variant="secondary" onClick={() => setPanelOpen(true)}>
              Open SidePanel
            </Button>
          </div>

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Confirm Dispatch"
            description="Review trip details before assigning this vehicle."
            footer={
              <>
                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setModalOpen(false);
                    showToast({
                      variant: 'success',
                      title: 'Trip dispatched',
                      description: 'Driver has been notified on the portal.',
                    });
                  }}
                >
                  Confirm Dispatch
                </Button>
              </>
            }
          >
            <p className="leading-relaxed">
              Vehicle <span className="font-mono font-semibold">TN 11 BC 4092</span>{' '}
              will be assigned to booking <span className="font-mono">#AF-2410</span>{' '}
              on the Chennai → Madurai corridor.
            </p>
          </Modal>

          <SidePanel
            open={panelOpen}
            onClose={() => setPanelOpen(false)}
            title="Vehicle Details"
            description="Live compliance & assignment snapshot."
            footer={
              <Button variant="primary" onClick={() => setPanelOpen(false)}>
                Done
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">Plate</span>
                <span className="font-mono font-semibold">TN 11 BC 4092</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">Status</span>
                <Badge variant="success" dot>
                  Active
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">FC Expiry</span>
                <span className="tabular-nums">15 Dec 2027</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">Permit</span>
                <span className="tabular-nums">20 Dec 2027</span>
              </div>
            </div>
          </SidePanel>
        </SectionBlock>

        {/* Toast */}
        <SectionBlock
          title="Toast"
          description="Static previews of each semantic status plus a live trigger."
        >
          <div className="space-y-2.5">
            <Toast
              variant="success"
              title="Invoice marked paid"
              description="Receipt #INV-882 saved to billing ledger."
            />
            <Toast
              variant="warning"
              title="Permit expiring soon"
              description="TN 09 DK 8814 permit expires in 12 days."
            />
            <Toast
              variant="error"
              title="Failed to sync odometer"
              description="Please check connection and retry."
            />
            <Toast
              variant="info"
              title="Driver checked in"
              description="Karthik M. started shift at Chennai Hub."
            />
          </div>
          <div className="pt-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                showToast({
                  variant: 'info',
                  title: 'Live toast notification',
                  description: `Triggered from ${mode} mode preview.`,
                })
              }
            >
              Trigger live toast
            </Button>
          </div>
        </SectionBlock>

        {/* EmptyState */}
        <SectionBlock
          title="EmptyState"
          description="Consistent placeholder for empty lists, filters, or search results."
        >
          <Card padded={false}>
            <EmptyState
              icon={<Truck className="h-5 w-5" />}
              title="No vehicles registered yet"
              description="Add your first truck or container to start assigning trips and tracking compliance."
              action={
                <>
                  <Button variant="secondary" size="sm">
                    Import CSV
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                  >
                    Add Vehicle
                  </Button>
                </>
              }
            />
          </Card>
        </SectionBlock>

        {/* Skeleton */}
        <SectionBlock
          title="Skeleton"
          description="Subtle loading placeholders matching card and text geometry."
        >
          <div className="space-y-3">
            <SkeletonCard />
            <div className="rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
              <Skeleton className="h-4 w-32" />
              <SkeletonText lines={3} />
            </div>
          </div>
        </SectionBlock>
      </div>
    </div>
  );
};

export const DesignSystemView: React.FC<DesignSystemViewProps> = ({
  onNavigateRoute,
}) => {
  const [viewMode, setViewMode] = useState<'both' | 'light' | 'dark'>('both');

  return (
    <ToastProvider>
      <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans">
        {/* Sticky top header */}
        <header className="sticky top-0 z-30 border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              {onNavigateRoute && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onNavigateRoute('/')}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  Back
                </Button>
              )}
              <div>
                <h1 className="text-lg font-bold tracking-tight">
                  AarFleet Design System
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Tailwind v4 tokens &amp; reusable UI components (light &amp; dark)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-ds border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-950 p-1">
              <button
                type="button"
                onClick={() => setViewMode('both')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'both'
                    ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-neutral-50'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Both
              </button>
              <button
                type="button"
                onClick={() => setViewMode('light')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'light'
                    ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-neutral-50'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setViewMode('dark')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'dark'
                    ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-neutral-50'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>
        </header>

        {/* Showcase content */}
        <main className="mx-auto max-w-[1440px] p-4 sm:p-6">
          <div
            className={
              viewMode === 'both'
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start'
                : 'max-w-3xl mx-auto'
            }
          >
            {(viewMode === 'both' || viewMode === 'light') && (
              <ThemeShowcasePanel mode="light" />
            )}
            {(viewMode === 'both' || viewMode === 'dark') && (
              <ThemeShowcasePanel mode="dark" />
            )}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
};
