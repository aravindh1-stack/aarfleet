-- =============================================================================
-- AarFleet Performance Optimization Migration
-- 1. Composite indexes on company_id + common filter/sort columns
-- 2. Wrap RLS helper calls in scalar subselects (InitPlan) for per-query eval
-- 3. Single RPC for Dashboard KPIs (public.get_dashboard_kpis)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COMPOSITE INDEXES (company_id + common filter / sort columns)
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_vehicles_company_status
  ON public.vehicles (company_id, status);
CREATE INDEX IF NOT EXISTS idx_vehicles_company_created
  ON public.vehicles (company_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_drivers_company_status
  ON public.drivers (company_id, account_status);
CREATE INDEX IF NOT EXISTS idx_drivers_company_created
  ON public.drivers (company_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_driver_attendance_company_date
  ON public.driver_attendance (company_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_leads_company_stage_created
  ON public.leads (company_id, stage, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_company_status_created
  ON public.bookings (company_id, dispatch_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_company_start_date
  ON public.bookings (company_id, trip_start_date DESC);

CREATE INDEX IF NOT EXISTS idx_duty_logs_company_logged_at
  ON public.duty_logs (company_id, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_fuel_logs_company_filled_at
  ON public.fuel_logs (company_id, filled_at DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_company_status_issued
  ON public.invoices (company_id, payment_status, issued_at DESC);

CREATE INDEX IF NOT EXISTS idx_hubs_company_created
  ON public.hubs (company_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 2. SINGLE RPC FOR DASHBOARD KPIs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_dashboard_kpis(
  p_company_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID := COALESCE(p_company_id, (SELECT public.get_my_company_id()));
  v_result JSONB;
BEGIN
  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Workspace not resolved';
  END IF;

  IF v_company_id <> (SELECT public.get_my_company_id())
     AND NOT (SELECT public.is_platform_admin()) THEN
    RAISE EXCEPTION 'Unauthorized workspace access';
  END IF;

  SELECT jsonb_build_object(
    'total_vehicles', (SELECT COUNT(*) FROM public.vehicles v WHERE v.company_id = v_company_id),
    'active_vehicles', (SELECT COUNT(*) FROM public.vehicles v WHERE v.company_id = v_company_id AND v.status NOT IN ('grounded', 'maintenance')),
    'grounded_vehicles', (SELECT COUNT(*) FROM public.vehicles v WHERE v.company_id = v_company_id AND v.status IN ('grounded', 'maintenance')),
    'active_trips', (SELECT COUNT(*) FROM public.bookings b WHERE b.company_id = v_company_id AND b.dispatch_status <> 'delivered'),
    'delivered_trips', (SELECT COUNT(*) FROM public.bookings b WHERE b.company_id = v_company_id AND b.dispatch_status = 'delivered'),
    'total_leads', (SELECT COUNT(*) FROM public.leads l WHERE l.company_id = v_company_id),
    'open_leads', (SELECT COUNT(*) FROM public.leads l WHERE l.company_id = v_company_id AND l.stage <> 'converted'),
    'pipeline_value', COALESCE((SELECT SUM(l.estimated_value) FROM public.leads l WHERE l.company_id = v_company_id AND l.stage <> 'converted'), 0),
    'total_revenue', COALESCE((SELECT SUM(i.total_amount) FROM public.invoices i WHERE i.company_id = v_company_id), 0),
    'collected_revenue', COALESCE((SELECT SUM(i.paid_amount) FROM public.invoices i WHERE i.company_id = v_company_id), 0),
    'pending_receivables', COALESCE((SELECT SUM(GREATEST(0, i.total_amount - i.paid_amount)) FROM public.invoices i WHERE i.company_id = v_company_id AND i.payment_status <> 'paid'), 0),
    'overdue_invoices', (SELECT COUNT(*) FROM public.invoices i WHERE i.company_id = v_company_id AND i.payment_status = 'overdue'),
    'expiring_vehicles', (
      SELECT COUNT(*) FROM public.vehicles v
      WHERE v.company_id = v_company_id
        AND (
          v.fc_expiry <= CURRENT_DATE + INTERVAL '15 days'
          OR v.permit_expiry <= CURRENT_DATE + INTERVAL '15 days'
          OR v.insurance_expiry <= CURRENT_DATE + INTERVAL '15 days'
        )
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_kpis(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_dashboard_kpis(UUID) TO authenticated;
