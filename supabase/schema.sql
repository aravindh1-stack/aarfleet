-- =============================================================================
-- AarFleet Transport Management SaaS - Production PostgreSQL Schema (Supabase)
-- Multi-Tenant Architecture with Strict Row-Level Security (RLS)
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- 1. CORE MULTI-TENANT TABLES
-- =============================================================================

-- 1.1 Companies (Tenant Root)
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  gstin TEXT,
  address TEXT,
  state_code TEXT,
  invoice_prefix TEXT NOT NULL DEFAULT 'INV-',
  plan_tier TEXT NOT NULL DEFAULT 'starter',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  expiry_alert_days INTEGER NOT NULL DEFAULT 15,
  tax_config JSONB NOT NULL DEFAULT '{"cgst_enabled":true,"cgst_rate":6,"cgst_code":"996511","sgst_enabled":true,"sgst_rate":6,"sgst_code":"996511","igst_enabled":true,"igst_rate":12,"igst_code":"996511"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 Company Users (Tenant Membership & RBAC)
CREATE TABLE IF NOT EXISTS public.company_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'dispatcher', 'accountant', 'driver')),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_company_users_company_user UNIQUE (company_id, user_id)
);

-- 1.3 Vehicles
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  reg_number TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  capacity_tons NUMERIC(10, 2),
  target_mileage_kmpl NUMERIC(6, 2) NOT NULL DEFAULT 3.20,
  rc_expiry DATE,
  fc_expiry DATE,
  permit_expiry DATE,
  insurance_expiry DATE,
  status TEXT NOT NULL DEFAULT 'idle',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_vehicles_company_reg UNIQUE (company_id, reg_number)
);

-- 1.4 Drivers
CREATE TABLE IF NOT EXISTS public.drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  license_number TEXT NOT NULL,
  license_expiry DATE,
  salary_type TEXT NOT NULL DEFAULT 'monthly',
  base_salary NUMERIC(12, 2) NOT NULL DEFAULT 0,
  assigned_vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  account_status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_drivers_company_user UNIQUE (company_id, user_id)
);

-- 1.5 Driver Attendance
CREATE TABLE IF NOT EXISTS public.driver_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('present', 'on_trip', 'leave', 'absent')),
  CONSTRAINT uq_driver_attendance_day UNIQUE (company_id, driver_id, date)
);

-- 1.6 Leads (CRM Pipeline)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  source TEXT,
  origin TEXT,
  destination TEXT,
  estimated_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'quoted', 'converted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.7 Bookings (Dispatch & Trips)
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  booking_code TEXT NOT NULL,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_gstin TEXT,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  trip_start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date DATE,
  estimated_km NUMERIC(10, 2) NOT NULL DEFAULT 0,
  pickup_eta TIMESTAMPTZ,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  freight_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  toll_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  driver_batta NUMERIC(12, 2) NOT NULL DEFAULT 0,
  advance_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
  dispatch_status TEXT NOT NULL DEFAULT 'assigned' CHECK (
    dispatch_status IN ('assigned', 'en_route', 'reached', 'loading', 'in_transit', 'delivered')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_bookings_company_code UNIQUE (company_id, booking_code)
);

-- 1.8 Duty Logs (Odometer & Trip Verification)
CREATE TABLE IF NOT EXISTS public.duty_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  start_odometer NUMERIC(12, 2) NOT NULL,
  end_odometer NUMERIC(12, 2),
  distance_km NUMERIC(12, 2) GENERATED ALWAYS AS (COALESCE(end_odometer, start_odometer) - start_odometer) STORED,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  logged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_duty_logs_odometer CHECK (end_odometer IS NULL OR end_odometer >= start_odometer)
);

-- 1.9 Fuel Logs
CREATE TABLE IF NOT EXISTS public.fuel_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  liters NUMERIC(10, 2) NOT NULL CHECK (liters > 0),
  cost NUMERIC(12, 2) NOT NULL CHECK (cost >= 0),
  odometer_at_fill NUMERIC(12, 2),
  computed_mileage NUMERIC(8, 2),
  low_mileage_flag BOOLEAN NOT NULL DEFAULT false,
  station_name TEXT,
  receipt_url TEXT,
  filled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.10 Invoices (GST Billing)
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  cgst NUMERIC(12, 2) NOT NULL DEFAULT 0,
  sgst NUMERIC(12, 2) NOT NULL DEFAULT 0,
  igst NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'partial' CHECK (payment_status IN ('paid', 'partial', 'overdue')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_invoices_company_number UNIQUE (company_id, invoice_number)
);

-- 1.11 Integrations (FASTag, GPS, WhatsApp, Tally, etc.)
CREATE TABLE IF NOT EXISTS public.integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT uq_integrations_company_provider UNIQUE (company_id, provider)
);

-- 1.12 Platform Admins (AarGa Hub Super Admins - strictly separate from tenant company_users)
CREATE TABLE IF NOT EXISTS public.platform_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'AarGa Hub Admin',
  platform_role TEXT NOT NULL DEFAULT 'super_admin' CHECK (platform_role IN ('super_admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.14 Platform Audit Logs (Super Admin Activity Trail)
CREATE TABLE IF NOT EXISTS public.platform_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  target_label TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.13 Company Onboarding Requests (Owner-Only Verification Gate)
CREATE TABLE IF NOT EXISTS public.company_onboarding_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  owner_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  city TEXT NOT NULL,
  state_name TEXT NOT NULL,
  state_code TEXT,
  gstin TEXT,
  fleet_size INTEGER NOT NULL DEFAULT 1,
  approval_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    approval_status IN ('pending_review', 'approved', 'rejected', 'info_requested')
  ),
  review_note TEXT,
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_onboarding_owner_user UNIQUE (owner_user_id)
);

-- 1.15 Hubs (Company Origin / Destination Hubs)
CREATE TABLE IF NOT EXISTS public.hubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_hubs_company_name UNIQUE (company_id, name)
);

-- =============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- =============================================================================

-- 2.0 Check if current authenticated user is a Platform Admin (AarGa Hub)
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    WHERE pa.user_id = auth.uid()
  );
$$;

-- 2.1 Resolve current authenticated user's active company_id
CREATE OR REPLACE FUNCTION public.get_my_company_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT cu.company_id
  FROM public.company_users cu
  WHERE cu.user_id = auth.uid()
    AND cu.status = 'active'
  ORDER BY cu.created_at DESC
  LIMIT 1;
$$;

-- 2.2 Resolve current authenticated user's role in their active company
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT cu.role
  FROM public.company_users cu
  WHERE cu.user_id = auth.uid()
    AND cu.status = 'active'
  ORDER BY cu.created_at DESC
  LIMIT 1;
$$;

-- 2.3 Resolve current authenticated user's driver_id (if role = 'driver')
CREATE OR REPLACE FUNCTION public.get_my_driver_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id
  FROM public.drivers d
  WHERE d.user_id = auth.uid()
    AND d.company_id = public.get_my_company_id()
  LIMIT 1;
$$;

-- 2.4 Auto-generate unique driver username (e.g., DRV-TN34-004) on INSERT
CREATE OR REPLACE FUNCTION public.generate_driver_username()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg_number TEXT;
  v_cleaned_reg TEXT;
  v_rto_prefix TEXT := 'TN01';
  v_seq INTEGER;
  v_candidate TEXT;
BEGIN
  IF NEW.username IS NOT NULL AND btrim(NEW.username) <> '' THEN
    NEW.username := upper(btrim(NEW.username));
    RETURN NEW;
  END IF;

  -- Extract RTO prefix from assigned vehicle registration if available
  IF NEW.assigned_vehicle_id IS NOT NULL THEN
    SELECT v.reg_number
    INTO v_reg_number
    FROM public.vehicles v
    WHERE v.id = NEW.assigned_vehicle_id;

    IF v_reg_number IS NOT NULL THEN
      v_cleaned_reg := upper(regexp_replace(v_reg_number, '\s+', '', 'g'));
      IF v_cleaned_reg ~ '^[A-Z]{2}[0-9]{2}' THEN
        v_rto_prefix := substring(v_cleaned_reg FROM 1 FOR 4);
      END IF;
    END IF;
  END IF;

  -- Start sequence from existing company driver count + 1
  SELECT COUNT(*) + 1
  INTO v_seq
  FROM public.drivers d
  WHERE d.company_id = NEW.company_id;

  LOOP
    v_candidate := format('DRV-%s-%s', v_rto_prefix, lpad(v_seq::TEXT, 3, '0'));
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.drivers d WHERE upper(d.username) = v_candidate
    );
    v_seq := v_seq + 1;
  END LOOP;

  NEW.username := v_candidate;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_drivers_auto_username ON public.drivers;
CREATE TRIGGER trg_drivers_auto_username
  BEFORE INSERT ON public.drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_driver_username();

-- 2.5 Secure RPC for newly signed-up owners to provision their workspace
CREATE OR REPLACE FUNCTION public.create_company_workspace(
  company_name TEXT,
  owner_gstin TEXT DEFAULT NULL,
  owner_state_code TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_clean_name TEXT;
  v_clean_gstin TEXT;
  v_state_code TEXT;
  v_prefix TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a company workspace';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.company_users cu
    WHERE cu.user_id = v_user_id
      AND cu.status = 'active'
  ) THEN
    RAISE EXCEPTION 'User already belongs to an active company workspace';
  END IF;

  v_clean_name := btrim(company_name);
  IF v_clean_name IS NULL OR v_clean_name = '' THEN
    RAISE EXCEPTION 'Company name is required';
  END IF;

  v_clean_gstin := NULLIF(upper(btrim(COALESCE(owner_gstin, ''))), '');

  v_state_code := NULLIF(btrim(COALESCE(owner_state_code, '')), '');
  IF v_state_code IS NULL AND v_clean_gstin IS NOT NULL AND v_clean_gstin ~ '^[0-9]{2}' THEN
    v_state_code := substring(v_clean_gstin FROM 1 FOR 2);
  END IF;

  -- Derive invoice prefix from company initials (up to 3 chars)
  SELECT COALESCE(
    NULLIF(
      left(
        string_agg(upper(left(word, 1)), ''),
        3
      ),
      ''
    ),
    'INV'
  ) || '-'
  INTO v_prefix
  FROM regexp_split_to_table(v_clean_name, '\s+') AS word
  WHERE word <> '';

  INSERT INTO public.companies (
    name,
    gstin,
    state_code,
    invoice_prefix
  )
  VALUES (
    v_clean_name,
    v_clean_gstin,
    v_state_code,
    v_prefix
  )
  RETURNING id INTO v_company_id;

  INSERT INTO public.company_users (
    company_id,
    user_id,
    role,
    status
  )
  VALUES (
    v_company_id,
    v_user_id,
    'admin',
    'active'
  );

  RETURN v_company_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_company_workspace(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_company_workspace(TEXT, TEXT, TEXT) TO authenticated;

-- 2.6 Driver Assigned Trip Summary View (RLS enforced via security_invoker)
CREATE OR REPLACE VIEW public.driver_trip_summary
WITH (security_invoker = true)
AS
SELECT
  b.id AS booking_id,
  b.company_id,
  b.booking_code,
  b.driver_id,
  b.vehicle_id,
  v.reg_number AS vehicle_reg_number,
  v.vehicle_type,
  b.customer_name,
  b.origin,
  b.destination,
  b.pickup_eta,
  b.dispatch_status,
  b.driver_batta,
  b.advance_paid,
  COALESCE(SUM(dl.distance_km), 0) AS logged_distance_km,
  COALESCE(SUM(fl.liters), 0) AS total_fuel_liters,
  COALESCE(SUM(fl.cost), 0) AS total_fuel_cost,
  b.created_at
FROM public.bookings b
LEFT JOIN public.vehicles v ON v.id = b.vehicle_id
LEFT JOIN public.duty_logs dl ON dl.booking_id = b.id
LEFT JOIN public.fuel_logs fl ON fl.booking_id = b.id
GROUP BY
  b.id,
  b.company_id,
  b.booking_code,
  b.driver_id,
  b.vehicle_id,
  v.reg_number,
  v.vehicle_type,
  b.customer_name,
  b.origin,
  b.destination,
  b.pickup_eta,
  b.dispatch_status,
  b.driver_batta,
  b.advance_paid,
  b.created_at;

-- =============================================================================
-- 3. ROW-LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duty_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_onboarding_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hubs ENABLE ROW LEVEL SECURITY;

-- 3.1 companies
CREATE POLICY "companies_select_own"
  ON public.companies
  FOR SELECT
  TO authenticated
  USING (id = (select public.get_my_company_id()));

CREATE POLICY "companies_update_admin"
  ON public.companies
  FOR UPDATE
  TO authenticated
  USING (
    id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'admin'
  )
  WITH CHECK (
    id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'admin'
  );

-- 3.2 company_users
CREATE POLICY "company_users_select_own_or_office"
  ON public.company_users
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (
      company_id = (select public.get_my_company_id())
      AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
    )
  );

CREATE POLICY "company_users_manage_admin"
  ON public.company_users
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'admin'
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'admin'
  );

-- 3.3 vehicles
CREATE POLICY "vehicles_office_all"
  ON public.vehicles
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "vehicles_driver_select_assigned"
  ON public.vehicles
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND (
      id IN (
        SELECT d.assigned_vehicle_id
        FROM public.drivers d
        WHERE d.id = (select public.get_my_driver_id())
          AND d.assigned_vehicle_id IS NOT NULL
      )
      OR id IN (
        SELECT b.vehicle_id
        FROM public.bookings b
        WHERE b.driver_id = (select public.get_my_driver_id())
          AND b.vehicle_id IS NOT NULL
      )
    )
  );

-- 3.4 drivers
CREATE POLICY "drivers_office_all"
  ON public.drivers
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "drivers_driver_select_own"
  ON public.drivers
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND user_id = (select auth.uid())
  );

-- 3.5 driver_attendance
CREATE POLICY "driver_attendance_office_all"
  ON public.driver_attendance
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "driver_attendance_driver_select_own"
  ON public.driver_attendance
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

CREATE POLICY "driver_attendance_driver_insert_own"
  ON public.driver_attendance
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

-- 3.6 leads
CREATE POLICY "leads_office_all"
  ON public.leads
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

-- 3.7 bookings
CREATE POLICY "bookings_office_all"
  ON public.bookings
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "bookings_driver_select_own"
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

CREATE POLICY "bookings_driver_update_own"
  ON public.bookings
  FOR UPDATE
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

-- 3.8 duty_logs
CREATE POLICY "duty_logs_office_all"
  ON public.duty_logs
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "duty_logs_driver_select_own"
  ON public.duty_logs
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

CREATE POLICY "duty_logs_driver_insert_own"
  ON public.duty_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

-- 3.9 fuel_logs
CREATE POLICY "fuel_logs_office_all"
  ON public.fuel_logs
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "fuel_logs_driver_select_own"
  ON public.fuel_logs
  FOR SELECT
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

CREATE POLICY "fuel_logs_driver_insert_own"
  ON public.fuel_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) = 'driver'
    AND driver_id = (select public.get_my_driver_id())
  );

-- 3.10 invoices
CREATE POLICY "invoices_office_all"
  ON public.invoices
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

-- 3.11 integrations
CREATE POLICY "integrations_office_all"
  ON public.integrations
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

-- 3.12 platform_admins
CREATE POLICY "platform_admins_select_own"
  ON public.platform_admins
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- 3.13 company_onboarding_requests
CREATE POLICY "onboarding_select_own_or_admin"
  ON public.company_onboarding_requests
  FOR SELECT
  TO authenticated
  USING (
    owner_user_id = (select auth.uid())
    OR (select public.is_platform_admin())
  );

CREATE POLICY "onboarding_insert_own"
  ON public.company_onboarding_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_user_id = (select auth.uid()));

CREATE POLICY "onboarding_update_admin"
  ON public.company_onboarding_requests
  FOR UPDATE
  TO authenticated
  USING ((select public.is_platform_admin()))
  WITH CHECK ((select public.is_platform_admin()));

-- 3.14 platform_audit_logs (Super Admin read/insert only)
CREATE POLICY "audit_logs_super_admin_select"
  ON public.platform_audit_logs
  FOR SELECT
  TO authenticated
  USING ((select public.is_platform_admin()));

CREATE POLICY "audit_logs_super_admin_insert"
  ON public.platform_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK ((select public.is_platform_admin()));

-- 3.15 hubs
CREATE POLICY "hubs_office_all"
  ON public.hubs
  FOR ALL
  TO authenticated
  USING (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  )
  WITH CHECK (
    company_id = (select public.get_my_company_id())
    AND (select public.get_my_role()) IN ('admin', 'dispatcher', 'accountant')
  );

CREATE POLICY "hubs_driver_select"
  ON public.hubs
  FOR SELECT
  TO authenticated
  USING (company_id = (select public.get_my_company_id()));

-- =============================================================================
-- 4. PERFORMANCE INDEXES
-- =============================================================================

-- companies
CREATE INDEX IF NOT EXISTS idx_companies_created_at ON public.companies (created_at DESC);

-- company_users
CREATE INDEX IF NOT EXISTS idx_company_users_company_id ON public.company_users (company_id);
CREATE INDEX IF NOT EXISTS idx_company_users_user_id ON public.company_users (user_id);
CREATE INDEX IF NOT EXISTS idx_company_users_created_at ON public.company_users (created_at DESC);

-- vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_company_id ON public.vehicles (company_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_at ON public.vehicles (created_at DESC);

-- drivers
CREATE INDEX IF NOT EXISTS idx_drivers_company_id ON public.drivers (company_id);
CREATE INDEX IF NOT EXISTS idx_drivers_user_id ON public.drivers (user_id);
CREATE INDEX IF NOT EXISTS idx_drivers_assigned_vehicle_id ON public.drivers (assigned_vehicle_id);
CREATE INDEX IF NOT EXISTS idx_drivers_created_at ON public.drivers (created_at DESC);

-- driver_attendance
CREATE INDEX IF NOT EXISTS idx_driver_attendance_company_id ON public.driver_attendance (company_id);
CREATE INDEX IF NOT EXISTS idx_driver_attendance_driver_id ON public.driver_attendance (driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_attendance_date ON public.driver_attendance (date DESC);

-- leads
CREATE INDEX IF NOT EXISTS idx_leads_company_id ON public.leads (company_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads (created_at DESC);

-- bookings
CREATE INDEX IF NOT EXISTS idx_bookings_company_id ON public.bookings (company_id);
CREATE INDEX IF NOT EXISTS idx_bookings_vehicle_id ON public.bookings (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_bookings_driver_id ON public.bookings (driver_id);
CREATE INDEX IF NOT EXISTS idx_bookings_lead_id ON public.bookings (lead_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON public.bookings (created_at DESC);

-- duty_logs
CREATE INDEX IF NOT EXISTS idx_duty_logs_company_id ON public.duty_logs (company_id);
CREATE INDEX IF NOT EXISTS idx_duty_logs_booking_id ON public.duty_logs (booking_id);
CREATE INDEX IF NOT EXISTS idx_duty_logs_vehicle_id ON public.duty_logs (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_duty_logs_driver_id ON public.duty_logs (driver_id);
CREATE INDEX IF NOT EXISTS idx_duty_logs_logged_at ON public.duty_logs (logged_at DESC);

-- fuel_logs
CREATE INDEX IF NOT EXISTS idx_fuel_logs_company_id ON public.fuel_logs (company_id);
CREATE INDEX IF NOT EXISTS idx_fuel_logs_booking_id ON public.fuel_logs (booking_id);
CREATE INDEX IF NOT EXISTS idx_fuel_logs_vehicle_id ON public.fuel_logs (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_fuel_logs_driver_id ON public.fuel_logs (driver_id);
CREATE INDEX IF NOT EXISTS idx_fuel_logs_filled_at ON public.fuel_logs (filled_at DESC);

-- invoices
CREATE INDEX IF NOT EXISTS idx_invoices_company_id ON public.invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_booking_id ON public.invoices (booking_id);
CREATE INDEX IF NOT EXISTS idx_invoices_issued_at ON public.invoices (issued_at DESC);

-- integrations
CREATE INDEX IF NOT EXISTS idx_integrations_company_id ON public.integrations (company_id);

-- company_onboarding_requests
CREATE INDEX IF NOT EXISTS idx_onboarding_owner_user_id ON public.company_onboarding_requests (owner_user_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_approval_status ON public.company_onboarding_requests (approval_status);
CREATE INDEX IF NOT EXISTS idx_onboarding_created_at ON public.company_onboarding_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hubs_company_id ON public.hubs (company_id);

-- =============================================================================
-- 5. ROLE PRIVILEGES (Required for PostgREST / Supabase Client & Admin Access)
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;


-- =============================================================================
-- 6. COMPOSITE PERFORMANCE INDEXES & DASHBOARD KPI RPC
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_vehicles_company_status ON public.vehicles (company_id, status);
CREATE INDEX IF NOT EXISTS idx_vehicles_company_created ON public.vehicles (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_drivers_company_status ON public.drivers (company_id, account_status);
CREATE INDEX IF NOT EXISTS idx_drivers_company_created ON public.drivers (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_driver_attendance_company_date ON public.driver_attendance (company_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_leads_company_stage_created ON public.leads (company_id, stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_company_status_created ON public.bookings (company_id, dispatch_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_company_start_date ON public.bookings (company_id, trip_start_date DESC);
CREATE INDEX IF NOT EXISTS idx_duty_logs_company_logged_at ON public.duty_logs (company_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_fuel_logs_company_filled_at ON public.fuel_logs (company_id, filled_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_company_status_issued ON public.invoices (company_id, payment_status, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_hubs_company_created ON public.hubs (company_id, created_at DESC);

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