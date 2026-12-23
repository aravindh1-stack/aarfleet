# Changelog

All notable changes to AarFleet are documented in this file.

## [Unreleased] - 2026-12-21

### Added
- **Driver PWA Weak-Network Improvements** (`src/components/views/DriverPortalView.tsx`, `src/utils/driverOfflineQueue.ts`, `src/utils/podStorage.ts`):
  - Rebuilt driver screens with lightweight `src/components/ui` components and `lucide-react` icons.
  - Replaced small status pills with a clear 3-stage **Trip Start → En Route → Delivered** progress stepper with large touch targets.
  - Enlarged numeric inputs (`min-h-[52px] text-lg tabular-nums`) with `inputMode="numeric"` / `inputMode="decimal"` for mobile numeric keypads.
  - Added `driverOfflineQueue` (`localStorage`) queuing trip step, odometer, fuel fill, and attendance updates when offline or on failed requests, displaying a clear **"Saved, will sync"** message, queued count badge, automatic reconnect sync, and manual **Sync Now** button.
  - Added client-side Canvas image compression (`compressImageFile`) and Supabase Storage upload (`uploadPodPhotoToStorage` to `pod-photos` bucket) for POD photos and fuel receipts, displaying compressed KB savings and keeping local previews if offline.
- **Performance Audit & Optimizations**:
  - **Route-level code splitting** (`src/App.tsx`): Lazy-loaded `/office/*`, `/driver/*`, `/super-admin/*`, and `/design` views via `React.lazy` + `Suspense` with `SkeletonCard` fallbacks. Reduced initial JS bundle from `881.92 kB` (`208.51 kB` gzip) to `685.90 kB` (`182.40 kB` gzip) while splitting 12 portal view chunks on demand.
  - **TanStack Query caching** (`src/lib/queryClient.ts`, `src/main.tsx`, `src/App.tsx`): Added `@tanstack/react-query` (`staleTime: 60s`, `gcTime: 5m`, `refetchOnWindowFocus: false`) for workspace data caching and automatic cleanup on sign-out.
  - **Paginated & projected Supabase queries** (`src/services/supabaseFleetService.ts`): Replaced `select('*')` in `loadWorkspaceState` with explicit column lists and enforced 25–50 row pagination (`DEFAULT_PAGE_SIZE = 50`) using `.range()`.
  - **Database performance migration** (`supabase/migrations/20261221_perf_indexes_rls_rpc.sql`, `supabase/schema.sql`):
    - Added 12 composite indexes on `company_id` + common filter/sort columns (`status`, `account_status`, `stage`, `dispatch_status`, `payment_status`, `trip_start_date`, `date`, `logged_at`, `filled_at`, `issued_at`, `created_at`).
    - Wrapped RLS helper calls (`get_my_company_id()`, `get_my_role()`, `get_my_driver_id()`, `is_platform_admin()`, `auth.uid()`) in scalar subselects `(select ...)` for InitPlan per-statement evaluation.
    - Added single `public.get_dashboard_kpis(p_company_id UUID)` RPC and `fetchDashboardKpis` client helper returning all dashboard KPI aggregates in one round-trip.
- **Redesigned Bookings New Load Screen** (`src/components/views/NewLoadBookingForm.tsx`, `src/components/views/BookingsTripsView.tsx`, `src/App.tsx`):
  - Single-page form built solely with `src/components/ui` components and `lucide-react` icons.
  - Added repeat-customer quick-fill selector at the top (autofills customer name and GSTIN from past trips).
  - Focused primary form on 5 required fields: **Customer**, **Pickup**, **Delivery**, **Vehicle & Driver** (availability-filtered), and **Freight amount**.
  - Moved all other existing database fields (hub/address toggle, trip start date, expected return date, approximate distance, advance paid, driver batta, FASTag toll, GSTIN & GST tax mode) into a collapsible **More details** section.
  - Updated `handleCreateBooking` in `src/App.tsx` to return the created `BookingTrip` and rethrow errors instead of redirecting away immediately.
  - Added post-save **success state** showing **Print LR**, **Send WhatsApp update**, and **Create another** (plus links to queue and trip details).
  - Added **loading** (`isLoading` button & disabled fields), **empty** (`EmptyState` when vehicles or drivers are missing), and **error** (inline field validation + error toast banner) states.
- **Role-Based Office Navigation Restructure** (`src/components/officeNavConfig.ts`, `src/components/Sidebar.tsx`, `src/components/MobileBottomNav.tsx`):
  - Reorganized Office navigation into 5 groups: **Home**, **Operations**, **Fleet**, **Money**, and **Insights and Settings** while preserving all existing `/office/*` routes.
  - Added role-based visibility: Owner/Admin (`admin` / `platform_admin`) sees all 5 groups; Dispatcher sees **Home, Operations, Fleet**; Accountant sees **Home, Money**.
  - Updated `MobileBottomNav` to render role-filtered group tabs plus **More** using design system tokens and `components/ui` styling.
- **Global Search & Global "+ New" Button** (`src/components/GlobalSearchModal.tsx`, `src/components/TopBar.tsx`):
  - Added `GlobalSearchModal` (triggered from TopBar or `Ctrl+K` / `Cmd+K`) searching across vehicle numbers, party/customer names, LR/booking numbers, invoices, and drivers, respecting role access.
  - Added global **+ New** quick-create button menu in `TopBar` with role-filtered shortcuts (New Load Booking, Add New Lead, Register Vehicle, Add New Driver, Log Diesel Fill, Update Odometer, Billing & Invoices).
  - Rebuilt `Sidebar`, `TopBar`, `GlobalSearchModal`, and `MobileBottomNav` using only `src/components/ui` primitives and `lucide-react` icons.
- **Tailwind v4 Design System Tokens** (`src/index.css`):
  - Added emerald primary scale (`--color-primary-50` through `--color-primary-950`, `--color-primary` / hover / active / foreground).
  - Added neutral scale (`--color-neutral-50` through `--color-neutral-950`).
  - Added semantic status tokens (`success`, `warning`, `error`, `info` with soft, border, and text shades).
  - Added spacing rhythm tokens (`--spacing-ds-4`, `8`, `12`, `16`, `24`, `32`).
  - Added default 12px radius token (`--radius-ds`) and single soft elevation shadow (`--shadow-soft` with `.dark` variant).
  - Preserved `Urbanist` font (`--font-sans`) and all existing theme variables without modifying any existing page styles.
- **Reusable UI Component Library** (`src/components/ui/`):
  - `cn.ts` — lightweight className merge helper.
  - `Button.tsx` — `primary`, `secondary`, and `destructive` variants with 44px minimum mobile touch height, loading state, and icon slots.
  - `Input.tsx` — labeled text input with helper text, error state, and left/right icon slots.
  - `Select.tsx` — styled native select with custom chevron, label, helper text, and error state.
  - `Card.tsx` — `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, and `CardFooter`.
  - `Badge.tsx` — semantic badge variants (`neutral`, `primary`, `success`, `warning`, `error`, `info`) with shared `STATUS_BADGE_MAP` and `getStatusBadgeVariant()` helper for AarFleet domain statuses.
  - `Table.tsx` — typed responsive table that displays tabular rows on desktop and automatically stacks into cards on mobile, with loading and empty states.
  - `Modal.tsx` — accessible dialog overlay with Escape key and backdrop close.
  - `SidePanel.tsx` — slide-over drawer panel with Escape key and backdrop close.
  - `Toast.tsx` — semantic toast component, `ToastProvider`, and `useToast` hook.
  - `EmptyState.tsx` — consistent empty-state layout with icon, description, and actions.
  - `Skeleton.tsx` — `Skeleton`, `SkeletonText`, and `SkeletonCard` loading placeholders.
  - `index.ts` — barrel export for the component library.
- **Design System Showcase Route** (`/design`):
  - Added `src/components/views/DesignSystemView.tsx` showcasing all tokens and components in both light and dark modes (side-by-side or toggled individually).
  - Registered `/design` route in `src/App.tsx` (renders immediately without affecting authentication or existing pages).

### Unchanged
- No existing application pages, features, or data logic were modified.
