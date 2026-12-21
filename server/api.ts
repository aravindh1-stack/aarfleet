import express, { type Request, type Response, type Router } from 'express';
import { getSupabaseAdmin } from './supabaseAdmin.js';

function generateTempPassword(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function normalizePhone(val: string): string {
  return val.replace(/[^\d]/g, '').slice(-10);
}

async function authenticateOfficeCaller(req: Request, res: Response) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Missing Authorization bearer token.' });
    return null;
  }

  const admin = getSupabaseAdmin();
  const { data: userRes, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userRes.user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return null;
  }

  const { data: membership, error: memErr } = await admin
    .from('company_users')
    .select('company_id, role, status')
    .eq('user_id', userRes.user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (memErr || !membership) {
    res.status(403).json({ error: 'No active company workspace membership found.' });
    return null;
  }

  if (!['admin', 'dispatcher'].includes(membership.role)) {
    res.status(403).json({ error: 'Only admin or dispatcher roles can manage driver accounts.' });
    return null;
  }

  return {
    admin,
    callerUserId: userRes.user.id,
    companyId: membership.company_id as string,
    role: membership.role as string,
  };
}

async function authenticatePlatformAdmin(req: Request, res: Response) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Missing Authorization bearer token.' });
    return null;
  }

  const admin = getSupabaseAdmin();
  const { data: userRes, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userRes.user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return null;
  }

  const { data: paRow, error: paErr } = await admin
    .from('platform_admins')
    .select('id, email, full_name')
    .eq('user_id', userRes.user.id)
    .maybeSingle();

  if (paErr || !paRow) {
    console.error('[authenticatePlatformAdmin] denied:', {
      userId: userRes.user.id,
      email: userRes.user.email,
      paErr: paErr?.message,
      hasRow: Boolean(paRow),
    });
    res.status(403).json({
      error: paErr?.message
        ? `Platform Admin check failed: ${paErr.message}`
        : 'Platform Admin (AarGa Hub) access required.',
    });
    return null;
  }

  return { admin, callerUserId: userRes.user.id, platformAdmin: paRow };
}

async function recordPlatformAudit(
  admin: ReturnType<typeof getSupabaseAdmin>,
  actorUserId: string,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string | null,
  targetLabel: string | null,
  details: Record<string, unknown> = {}
) {
  await admin.from('platform_audit_logs').insert({
    actor_user_id: actorUserId,
    actor_email: actorEmail,
    action,
    target_type: targetType,
    target_id: targetId,
    target_label: targetLabel,
    details,
  });
}

export function createApiRouter(): Router {
  const router = express.Router();
  router.use(express.json());

  /**
   * Resolve a DRV username or 10-digit phone number to an Auth email
   * so signInWithPassword works seamlessly from /login and /driver/login.
   */
  /**
   * Health check (reports boolean env readiness only, never secret values)
   */
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasSupabaseUrl: Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL),
      hasServiceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    });
  });

  router.post('/auth/resolve-identifier', async (req: Request, res: Response) => {
    try {
      const identifier = String(req.body?.identifier || '').trim();
      if (!identifier) {
        res.status(400).json({ error: 'Identifier is required.' });
        return;
      }

      if (identifier.includes('@')) {
        res.json({ email: identifier.toLowerCase() });
        return;
      }

      const admin = getSupabaseAdmin();
      const upperUsername = identifier.toUpperCase();
      const phoneDigits = normalizePhone(identifier);

      // 1. Check drivers by exact username
      let driverRow: { user_id: string | null; account_status: string } | null = null;
      const { data: byUsername } = await admin
        .from('drivers')
        .select('user_id, account_status')
        .eq('username', upperUsername)
        .limit(1)
        .maybeSingle();

      if (byUsername) {
        driverRow = byUsername;
      } else if (phoneDigits.length === 10) {
        const { data: phoneCandidates } = await admin
          .from('drivers')
          .select('user_id, phone, account_status')
          .ilike('phone', `%${phoneDigits.slice(-4)}%`)
          .limit(20);

        const matched = (phoneCandidates || []).find(
          (d) => normalizePhone(d.phone) === phoneDigits
        );
        if (matched) {
          driverRow = { user_id: matched.user_id, account_status: matched.account_status };
        }
      }

      if (!driverRow || !driverRow.user_id) {
        res.status(404).json({ error: 'Account not found. Check your email, phone, or DRV username.' });
        return;
      }

      if (driverRow.account_status === 'blocked' || driverRow.account_status === 'Blocked') {
        res.status(403).json({
          error: 'This driver account is suspended. Contact your dispatcher to reactivate access.',
        });
        return;
      }

      const { data: authUser, error: authErr } = await admin.auth.admin.getUserById(
        driverRow.user_id
      );
      if (authErr || !authUser.user?.email) {
        res.status(404).json({ error: 'Driver login credentials are not linked to an auth account.' });
        return;
      }

      res.json({ email: authUser.user.email });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to resolve login identifier.',
      });
    }
  });

  /**
   * Owner-Only Agency Onboarding Submission:
   * - If caller has a Bearer token (e.g. Google OAuth), uses that user_id
   * - Otherwise creates the Supabase Auth user via Admin API (email_confirm: true)
   * - Inserts/upserts the full application into `company_onboarding_requests`
   */
  router.post('/onboarding/submit', async (req: Request, res: Response) => {
    try {
      const admin = getSupabaseAdmin();
      const {
        legalName,
        tradeName,
        ownerName,
        email,
        phone,
        city,
        stateName,
        gstin,
        fleetSize,
        password,
      } = req.body || {};

      const cleanLegal = String(legalName || '').trim();
      const cleanTrade = String(tradeName || '').trim() || cleanLegal;
      const cleanOwner = String(ownerName || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanPhone = String(phone || '').trim();
      const cleanCity = String(city || '').trim();
      const cleanState = String(stateName || '').trim() || 'Tamil Nadu';
      const cleanGstin = String(gstin || '').trim().toUpperCase() || null;
      const cleanFleetSize = Math.max(1, Number(fleetSize) || 1);

      if (!cleanLegal || !cleanOwner || !cleanEmail || !cleanPhone || !cleanCity) {
        res.status(400).json({
          error: 'Agency legal name, owner name, email, phone, and city are required.',
        });
        return;
      }

      let userId: string | null = null;
      let usedExistingSession = false;

      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (token) {
        const { data: userRes } = await admin.auth.getUser(token);
        if (userRes.user) {
          userId = userRes.user.id;
          usedExistingSession = true;
        }
      }

      if (!userId) {
        if (!password || String(password).length < 6) {
          res.status(400).json({ error: 'Password must be at least 6 characters.' });
          return;
        }

        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email: cleanEmail,
          password: String(password),
          email_confirm: true,
          user_metadata: {
            full_name: cleanOwner,
            account_status: 'pending_approval',
          },
        });

        if (createErr || !created.user) {
          const msg = createErr?.message || 'Failed to create owner account.';
          if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('exists')) {
            res.status(409).json({
              error:
                'This email is already registered (e.g. via Google). Please sign in on /login or use Continue with Google on this page.',
            });
            return;
          }
          res.status(400).json({ error: msg });
          return;
        }

        userId = created.user.id;
      }

      const derivedStateCode =
        cleanGstin && /^[0-9]{2}/.test(cleanGstin) ? cleanGstin.slice(0, 2) : '33';

      const { data: reqRow, error: reqErr } = await admin
        .from('company_onboarding_requests')
        .upsert(
          {
            owner_user_id: userId,
            legal_name: cleanLegal,
            trade_name: cleanTrade,
            owner_name: cleanOwner,
            contact_email: cleanEmail,
            contact_phone: cleanPhone,
            city: cleanCity,
            state_name: cleanState,
            state_code: derivedStateCode,
            gstin: cleanGstin,
            fleet_size: cleanFleetSize,
            approval_status: 'pending_review',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'owner_user_id' }
        )
        .select('*')
        .single();

      if (reqErr || !reqRow) {
        res.status(400).json({
          error: reqErr?.message || 'Failed to save onboarding application.',
        });
        return;
      }

      res.status(201).json({
        request: reqRow,
        usedExistingSession,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to submit onboarding request.',
      });
    }
  });

  /**
   * Privileged driver creation:
   * - Generates unique DRV-<RTO>-<SEQ> username & 8-char temp password
   * - Creates Supabase Auth user via Admin API
   * - Inserts rows into `drivers` and `company_users` (`role = 'driver'`)
   * - Returns credentials once for Copy / WhatsApp Share
   */
  router.post('/drivers/create', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticateOfficeCaller(req, res);
      if (!ctx) return;

      const {
        name,
        mobile,
        email,
        licenseNumber,
        licenseExpiry,
        salaryType,
        salaryPackage,
        baseSalary: rawBaseSalary,
        assignedVehicle,
      } = req.body || {};

      const fullName = String(name || '').trim();
      const phone = String(mobile || '').trim();
      const licenseNo = String(licenseNumber || '').trim();

      if (!fullName || !phone || !licenseNo) {
        res.status(400).json({ error: 'Driver name, mobile number, and license number are required.' });
        return;
      }

      // Resolve assigned_vehicle_id from reg_number if supplied
      let assignedVehicleId: string | null = null;
      let resolvedVehicleReg = String(assignedVehicle || '').trim();
      if (resolvedVehicleReg) {
        const { data: veh } = await ctx.admin
          .from('vehicles')
          .select('id, reg_number')
          .eq('company_id', ctx.companyId)
          .eq('reg_number', resolvedVehicleReg)
          .limit(1)
          .maybeSingle();
        if (veh) {
          assignedVehicleId = veh.id;
          resolvedVehicleReg = veh.reg_number;
        }
      }

      // Generate unique DRV-<RTO>-<SEQ> username
      const cleanedReg = resolvedVehicleReg.replace(/\s+/g, '').toUpperCase();
      const rtoMatch = cleanedReg.match(/^([A-Z]{2}\d{2})/);
      const rtoPrefix = rtoMatch ? rtoMatch[1] : 'TN01';

      const { count } = await ctx.admin
        .from('drivers')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', ctx.companyId);

      let seq = (count || 0) + 1;
      let username = `DRV-${rtoPrefix}-${String(seq).padStart(3, '0')}`;
      while (true) {
        const { data: existing } = await ctx.admin
          .from('drivers')
          .select('id')
          .eq('username', username)
          .limit(1)
          .maybeSingle();
        if (!existing) break;
        seq += 1;
        username = `DRV-${rtoPrefix}-${String(seq).padStart(3, '0')}`;
      }

      const tempPassword = generateTempPassword(8);
      const rawEmail = String(email || '').trim().toLowerCase();
      const authEmail =
        rawEmail && rawEmail.includes('@')
          ? rawEmail
          : `${username.toLowerCase()}@driver.aarfleet.local`;

      const isTripBased = salaryType === 'trip_based';
      const baseSalary = isTripBased
        ? 0
        : Number(rawBaseSalary) ||
          Number(String(salaryPackage || '').replace(/,/g, '').match(/\d+/)?.[0] || 0);
      const resolvedSalaryType = isTripBased
        ? 'Load (Trip) Based'
        : String(salaryPackage || 'Monthly Salary');

      // 1. Create Supabase Auth User
      const { data: createdAuth, error: authErr } = await ctx.admin.auth.admin.createUser({
        email: authEmail,
        password: tempPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          username,
          role: 'driver',
          company_id: ctx.companyId,
        },
      });

      if (authErr || !createdAuth.user) {
        res.status(400).json({
          error: authErr?.message || 'Failed to create Supabase Auth account for driver.',
        });
        return;
      }

      const newUserId = createdAuth.user.id;

      // 2. Insert into drivers
      const { data: driverRow, error: drvErr } = await ctx.admin
        .from('drivers')
        .insert({
          company_id: ctx.companyId,
          user_id: newUserId,
          username,
          full_name: fullName,
          phone,
          license_number: licenseNo,
          license_expiry: licenseExpiry || null,
          salary_type: resolvedSalaryType,
          base_salary: baseSalary,
          assigned_vehicle_id: assignedVehicleId,
          account_status: 'active',
        })
        .select('*')
        .single();

      if (drvErr || !driverRow) {
        await ctx.admin.auth.admin.deleteUser(newUserId);
        res.status(400).json({
          error: drvErr?.message || 'Failed to insert driver record.',
        });
        return;
      }

      // 3. Insert into company_users
      const { error: cuErr } = await ctx.admin.from('company_users').insert({
        company_id: ctx.companyId,
        user_id: newUserId,
        role: 'driver',
        status: 'active',
      });

      if (cuErr) {
        await ctx.admin.from('drivers').delete().eq('id', driverRow.id);
        await ctx.admin.auth.admin.deleteUser(newUserId);
        res.status(400).json({
          error: cuErr.message || 'Failed to link driver to company_users.',
        });
        return;
      }

      const { data: companyRow } = await ctx.admin
        .from('companies')
        .select('name')
        .eq('id', ctx.companyId)
        .single();

      res.status(201).json({
        driver: driverRow,
        assignedVehicleReg: resolvedVehicleReg || 'Unassigned',
        credentials: {
          driverId: driverRow.id,
          driverName: driverRow.full_name,
          mobile: driverRow.phone,
          assignedVehicle: resolvedVehicleReg || 'Unassigned',
          username: driverRow.username,
          tempPassword,
          companyName: companyRow?.name || 'AarFleet Workspace',
        },
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unexpected server error creating driver.',
      });
    }
  });

  /**
   * Reset a driver's temporary password via Supabase Admin API
   */
  router.post('/drivers/reset-password', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticateOfficeCaller(req, res);
      if (!ctx) return;

      const driverId = String(req.body?.driverId || '').trim();
      if (!driverId) {
        res.status(400).json({ error: 'driverId is required.' });
        return;
      }

      const { data: driverRow, error: drvErr } = await ctx.admin
        .from('drivers')
        .select('id, user_id, username, full_name, phone, assigned_vehicle_id')
        .eq('id', driverId)
        .eq('company_id', ctx.companyId)
        .single();

      if (drvErr || !driverRow) {
        res.status(404).json({ error: 'Driver not found in this company workspace.' });
        return;
      }

      if (!driverRow.user_id) {
        res.status(400).json({ error: 'Driver does not have a linked Supabase Auth user.' });
        return;
      }

      const tempPassword = generateTempPassword(8);
      const { error: updErr } = await ctx.admin.auth.admin.updateUserById(driverRow.user_id, {
        password: tempPassword,
      });

      if (updErr) {
        res.status(400).json({ error: updErr.message });
        return;
      }

      let vehicleReg = 'Unassigned';
      if (driverRow.assigned_vehicle_id) {
        const { data: veh } = await ctx.admin
          .from('vehicles')
          .select('reg_number')
          .eq('id', driverRow.assigned_vehicle_id)
          .maybeSingle();
        if (veh?.reg_number) vehicleReg = veh.reg_number;
      }

      const { data: companyRow } = await ctx.admin
        .from('companies')
        .select('name')
        .eq('id', ctx.companyId)
        .single();

      res.json({
        credentials: {
          driverId: driverRow.id,
          driverName: driverRow.full_name,
          mobile: driverRow.phone,
          assignedVehicle: vehicleReg,
          username: driverRow.username,
          tempPassword,
          companyName: companyRow?.name || 'AarFleet Workspace',
          isReset: true,
        },
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to reset driver password.',
      });
    }
  });

  /**
   * Toggle driver login access (active <-> blocked) in DB + Supabase Auth ban
   */
  router.post('/drivers/toggle-status', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticateOfficeCaller(req, res);
      if (!ctx) return;

      const driverId = String(req.body?.driverId || '').trim();
      if (!driverId) {
        res.status(400).json({ error: 'driverId is required.' });
        return;
      }

      const { data: driverRow, error: drvErr } = await ctx.admin
        .from('drivers')
        .select('id, user_id, account_status')
        .eq('id', driverId)
        .eq('company_id', ctx.companyId)
        .single();

      if (drvErr || !driverRow) {
        res.status(404).json({ error: 'Driver not found in this company workspace.' });
        return;
      }

      const isCurrentlyActive = driverRow.account_status.toLowerCase() === 'active';
      const nextStatus = isCurrentlyActive ? 'blocked' : 'active';

      const { error: updDriverErr } = await ctx.admin
        .from('drivers')
        .update({ account_status: nextStatus })
        .eq('id', driverId)
        .eq('company_id', ctx.companyId);

      if (updDriverErr) {
        res.status(400).json({ error: updDriverErr.message });
        return;
      }

      if (driverRow.user_id) {
        await ctx.admin
          .from('company_users')
          .update({ status: nextStatus })
          .eq('user_id', driverRow.user_id)
          .eq('company_id', ctx.companyId);

        await ctx.admin.auth.admin.updateUserById(driverRow.user_id, {
          ban_duration: nextStatus === 'blocked' ? '876000h' : 'none',
        });
      }

      res.json({
        driverId,
        accountStatus: nextStatus === 'active' ? 'Active' : 'Blocked',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to toggle driver status.',
      });
    }
  });

  /**
   * List all agency onboarding requests (Platform Admin only)
   */
  router.get('/admin/approvals', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const { data, error } = await ctx.admin
        .from('company_onboarding_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({ requests: data || [] });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load onboarding requests.',
      });
    }
  });

  /**
   * Approve / Reject / Request Info for an agency onboarding request (Platform Admin only)
   */
  router.post('/admin/approvals/decide', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const requestId = String(req.body?.requestId || '').trim();
      const decision = String(req.body?.decision || '').trim();
      const reviewNote = String(req.body?.reviewNote || '').trim() || null;

      if (!requestId || !['approved', 'rejected', 'info_requested'].includes(decision)) {
        res.status(400).json({ error: 'Valid requestId and decision are required.' });
        return;
      }

      const { data: reqRow, error: reqErr } = await ctx.admin
        .from('company_onboarding_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (reqErr || !reqRow) {
        res.status(404).json({ error: 'Onboarding request not found.' });
        return;
      }

      let companyId = reqRow.company_id as string | null;

      if (decision === 'approved' && !companyId) {
        const displayName = String(reqRow.trade_name || reqRow.legal_name || 'AarFleet').trim();
        const initials =
          displayName
            .split(/\s+/)
            .filter(Boolean)
            .map((w: string) => w[0].toUpperCase())
            .join('')
            .slice(0, 3) || 'INV';

        const { data: newCompany, error: cmpErr } = await ctx.admin
          .from('companies')
          .insert({
            name: displayName,
            gstin: reqRow.gstin || null,
            address: `${reqRow.city}, ${reqRow.state_name}`,
            state_code: reqRow.state_code || '33',
            invoice_prefix: `${initials}-`,
            plan_tier: 'starter',
          })
          .select('id')
          .single();

        if (cmpErr || !newCompany) {
          res.status(400).json({ error: cmpErr?.message || 'Failed to provision company.' });
          return;
        }

        companyId = newCompany.id;

        const { error: cuErr } = await ctx.admin
          .from('company_users')
          .upsert(
            {
              company_id: companyId,
              user_id: reqRow.owner_user_id,
              role: 'admin',
              status: 'active',
            },
            { onConflict: 'company_id,user_id' }
          );

        if (cuErr) {
          res.status(400).json({ error: cuErr.message || 'Failed to grant admin role.' });
          return;
        }
      }

      const { data: updatedReq, error: updErr } = await ctx.admin
        .from('company_onboarding_requests')
        .update({
          approval_status: decision,
          review_note: reviewNote,
          company_id: companyId,
          reviewed_by: ctx.callerUserId,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .select('*')
        .single();

      if (updErr) {
        res.status(400).json({ error: updErr.message });
        return;
      }

      await ctx.admin.auth.admin.updateUserById(reqRow.owner_user_id, {
        user_metadata: {
          account_status: decision === 'approved' ? 'active' : decision,
          company_id: companyId,
        },
      });

      await recordPlatformAudit(
        ctx.admin,
        ctx.callerUserId,
        ctx.platformAdmin.email,
        `onboarding_${decision}`,
        'onboarding_request',
        requestId,
        reqRow.legal_name,
        { decision, reviewNote, companyId }
      );

      res.json({ request: updatedReq });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to process approval decision.',
      });
    }
  });

  // ==================== SUPER ADMIN COMMAND CENTER API ====================

  router.get('/super-admin/dashboard', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const [
        companiesRes,
        pendingRes,
        vehiclesRes,
        driversRes,
        bookingsMonthRes,
        recentPendingRes,
      ] = await Promise.all([
        ctx.admin.from('companies').select('id, status'),
        ctx.admin
          .from('company_onboarding_requests')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'pending_review'),
        ctx.admin
          .from('vehicles')
          .select('id', { count: 'exact', head: true })
          .neq('status', 'grounded'),
        ctx.admin.from('drivers').select('id', { count: 'exact', head: true }),
        ctx.admin
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', monthStart.toISOString()),
        ctx.admin
          .from('company_onboarding_requests')
          .select('*')
          .in('approval_status', ['pending_review', 'info_requested'])
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      const allCompanies = companiesRes.data || [];
      const suspendedTenants = allCompanies.filter((c) => c.status === 'suspended').length;

      res.json({
        kpis: {
          totalAgencies: allCompanies.length,
          pendingApprovals: pendingRes.count || 0,
          activeVehicles: vehiclesRes.count || 0,
          totalDrivers: driversRes.count || 0,
          bookingsThisMonth: bookingsMonthRes.count || 0,
          suspendedTenants,
        },
        recentPending: recentPendingRes.data || [],
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load Super Admin dashboard.',
      });
    }
  });

  router.get('/super-admin/tenants', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const [cmpRes, vehRes, drvRes, bkgRes, invRes] = await Promise.all([
        ctx.admin.from('companies').select('*').order('created_at', { ascending: false }),
        ctx.admin.from('vehicles').select('company_id'),
        ctx.admin.from('drivers').select('company_id'),
        ctx.admin.from('bookings').select('company_id, created_at'),
        ctx.admin.from('invoices').select('company_id'),
      ]);

      if (cmpRes.error) {
        res.status(400).json({ error: cmpRes.error.message });
        return;
      }

      const countBy = (rows: Array<{ company_id: string }> | null) => {
        const m = new Map<string, number>();
        (rows || []).forEach((r) => m.set(r.company_id, (m.get(r.company_id) || 0) + 1));
        return m;
      };

      const vehMap = countBy(vehRes.data);
      const drvMap = countBy(drvRes.data);
      const bkgMap = countBy(bkgRes.data);
      const invMap = countBy(invRes.data);

      const lastBkgMap = new Map<string, string>();
      (bkgRes.data || []).forEach((b) => {
        const prev = lastBkgMap.get(b.company_id);
        if (!prev || b.created_at > prev) {
          lastBkgMap.set(b.company_id, b.created_at);
        }
      });

      const tenants = (cmpRes.data || []).map((c) => ({
        id: c.id,
        name: c.name,
        gstin: c.gstin || '',
        address: c.address || '',
        state_code: c.state_code || '',
        plan_tier: c.plan_tier || 'starter',
        status: c.status || 'active',
        created_at: c.created_at,
        vehiclesCount: vehMap.get(c.id) || 0,
        driversCount: drvMap.get(c.id) || 0,
        bookingsCount: bkgMap.get(c.id) || 0,
        invoicesCount: invMap.get(c.id) || 0,
        lastActivityAt: lastBkgMap.get(c.id) || c.created_at,
      }));

      res.json({ tenants });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load tenants.',
      });
    }
  });

  router.post('/super-admin/tenants/:companyId/plan', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const companyId = req.params.companyId;
      const planTier = String(req.body?.planTier || '').trim().toLowerCase();
      if (!['starter', 'growth', 'enterprise'].includes(planTier)) {
        res.status(400).json({ error: 'Invalid plan tier.' });
        return;
      }

      const { data: updated, error } = await ctx.admin
        .from('companies')
        .update({ plan_tier: planTier })
        .eq('id', companyId)
        .select('id, name, plan_tier')
        .single();

      if (error || !updated) {
        res.status(400).json({ error: error?.message || 'Failed to update plan tier.' });
        return;
      }

      await recordPlatformAudit(
        ctx.admin,
        ctx.callerUserId,
        ctx.platformAdmin.email,
        'tenant_plan_updated',
        'company',
        companyId,
        updated.name,
        { plan_tier: planTier }
      );

      res.json({ company: updated });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update plan tier.',
      });
    }
  });

  router.post('/super-admin/tenants/:companyId/status', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const companyId = req.params.companyId;
      const nextStatus = String(req.body?.status || '').trim().toLowerCase();
      if (!['active', 'suspended'].includes(nextStatus)) {
        res.status(400).json({ error: 'Status must be active or suspended.' });
        return;
      }

      const { data: updated, error } = await ctx.admin
        .from('companies')
        .update({ status: nextStatus })
        .eq('id', companyId)
        .select('id, name, status')
        .single();

      if (error || !updated) {
        res.status(400).json({ error: error?.message || 'Failed to update tenant status.' });
        return;
      }

      await recordPlatformAudit(
        ctx.admin,
        ctx.callerUserId,
        ctx.platformAdmin.email,
        nextStatus === 'suspended' ? 'tenant_suspended' : 'tenant_activated',
        'company',
        companyId,
        updated.name,
        { status: nextStatus }
      );

      res.json({ company: updated });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update tenant status.',
      });
    }
  });

  router.get('/super-admin/tenants/:companyId/snapshot', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const companyId = req.params.companyId;
      const [cmpRes, bkgRes, drvRes, vehRes, notesRes] = await Promise.all([
        ctx.admin.from('companies').select('*').eq('id', companyId).single(),
        ctx.admin
          .from('bookings')
          .select('id, booking_code, customer_name, origin, destination, dispatch_status, freight_amount, created_at')
          .eq('company_id', companyId)
          .order('created_at', { ascending: false })
          .limit(10),
        ctx.admin
          .from('drivers')
          .select('id, username, full_name, phone, account_status, license_expiry')
          .eq('company_id', companyId)
          .order('created_at', { ascending: false }),
        ctx.admin
          .from('vehicles')
          .select('id, reg_number, vehicle_type, fc_expiry, permit_expiry, insurance_expiry, status')
          .eq('company_id', companyId),
        ctx.admin
          .from('platform_audit_logs')
          .select('*')
          .eq('target_id', companyId)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (cmpRes.error || !cmpRes.data) {
        res.status(404).json({ error: 'Tenant not found.' });
        return;
      }

      const alertDays = cmpRes.data.expiry_alert_days ?? 15;
      const now = Date.now();
      const expiryAlerts: Array<{ subject: string; doc: string; expiry: string }> = [];
      (vehRes.data || []).forEach((v) => {
        [
          ['FC', v.fc_expiry],
          ['Permit', v.permit_expiry],
          ['Insurance', v.insurance_expiry],
        ].forEach(([doc, dateVal]) => {
          if (dateVal) {
            const diffDays = Math.ceil((new Date(dateVal).getTime() - now) / 86400000);
            if (diffDays <= alertDays) {
              expiryAlerts.push({ subject: v.reg_number, doc: String(doc), expiry: String(dateVal) });
            }
          }
        });
      });

      res.json({
        company: cmpRes.data,
        recentTrips: bkgRes.data || [],
        drivers: drvRes.data || [],
        expiryAlerts,
        auditLogs: notesRes.data || [],
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load tenant snapshot.',
      });
    }
  });

  router.post('/super-admin/tenants/:companyId/audit-note', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const companyId = req.params.companyId;
      const note = String(req.body?.note || '').trim();
      if (!note) {
        res.status(400).json({ error: 'Audit note cannot be empty.' });
        return;
      }

      const { data: cmp } = await ctx.admin
        .from('companies')
        .select('name')
        .eq('id', companyId)
        .maybeSingle();

      await recordPlatformAudit(
        ctx.admin,
        ctx.callerUserId,
        ctx.platformAdmin.email,
        'tenant_audit_note',
        'company',
        companyId,
        cmp?.name || companyId,
        { note }
      );

      res.status(201).json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save audit note.',
      });
    }
  });

  router.get('/super-admin/audit', async (req: Request, res: Response) => {
    try {
      const ctx = await authenticatePlatformAdmin(req, res);
      if (!ctx) return;

      const { data, error } = await ctx.admin
        .from('platform_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({ logs: data || [] });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load platform audit logs.',
      });
    }
  });

  return router;
}
