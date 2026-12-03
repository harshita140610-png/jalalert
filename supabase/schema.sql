-- ============================================================================
-- JALALERT – JABALPUR | COMPLETE POSTGRESQL & SUPABASE SCHEMA
-- ============================================================================
-- Execute this file in the Supabase SQL Editor before running seed.sql.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. GEOGRAPHICAL DIRECTORY TABLES (Jabalpur Urban & Rural)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_number INTEGER NOT NULL UNIQUE CHECK (ward_number BETWEEN 1 AND 200),
  ward_name_en TEXT NOT NULL DEFAULT '',
  ward_name_hi TEXT NOT NULL DEFAULT '',
  zone_name TEXT DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.villages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  village_name_en TEXT NOT NULL,
  village_name_hi TEXT NOT NULL DEFAULT '',
  gram_panchayat TEXT NOT NULL DEFAULT '',
  block_name TEXT NOT NULL CHECK (
    block_name IN ('Jabalpur', 'Kundam', 'Majholi', 'Panagar', 'Patan', 'Shahpura', 'Sihora')
  ),
  tehsil TEXT NOT NULL DEFAULT '',
  pin_code TEXT DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (village_name_en, block_name)
);

CREATE TABLE IF NOT EXISTS public.localities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL UNIQUE,
  name_hi TEXT NOT NULL DEFAULT '',
  location_type TEXT NOT NULL DEFAULT 'urban' CHECK (location_type IN ('urban', 'rural')),
  ward_id UUID REFERENCES public.wards(id) ON DELETE SET NULL,
  block_name TEXT DEFAULT 'Jabalpur',
  pin_code TEXT DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. USERS / PROFILES & SAVED LOCATIONS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'municipal_staff', 'responder')),
  full_name TEXT NOT NULL DEFAULT '',
  mobile TEXT DEFAULT '',
  email TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi')),
  district TEXT NOT NULL DEFAULT 'Jabalpur',
  location_type TEXT NOT NULL DEFAULT 'urban' CHECK (location_type IN ('urban', 'rural')),
  ward_number INTEGER,
  village_name TEXT DEFAULT '',
  gram_panchayat TEXT DEFAULT '',
  block_name TEXT DEFAULT '',
  locality TEXT DEFAULT '',
  street_road TEXT DEFAULT '',
  landmark TEXT DEFAULT '',
  pin_code TEXT DEFAULT '',
  residential_address TEXT DEFAULT '',
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  notification_prefs JSONB NOT NULL DEFAULT '{
    "in_app": true,
    "push": false,
    "status_updates": true,
    "waterlogging_alerts": true,
    "rainfall_warnings": true,
    "road_closures": true,
    "resolved_updates": true
  }'::jsonb,
  privacy_prefs JSONB NOT NULL DEFAULT '{
    "hide_name_on_public_reports": false,
    "allow_gps_autofill": true
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_saved_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'urban' CHECK (location_type IN ('urban', 'rural')),
  ward_number INTEGER,
  village_name TEXT DEFAULT '',
  gram_panchayat TEXT DEFAULT '',
  block_name TEXT DEFAULT '',
  locality TEXT NOT NULL,
  landmark TEXT DEFAULT '',
  pin_code TEXT DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  alerts_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. WATERLOGGING REPORTS, PRIVATE CONTACT ISOLATION & COMMUNITY VERIFICATION
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.waterlogging_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT NOT NULL UNIQUE DEFAULT '',
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_display_name TEXT NOT NULL DEFAULT 'Resident',
  location_type TEXT NOT NULL DEFAULT 'urban' CHECK (location_type IN ('urban', 'rural')),
  ward_number INTEGER,
  village_name TEXT DEFAULT '',
  locality TEXT NOT NULL,
  street_road TEXT NOT NULL DEFAULT '',
  landmark TEXT DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'heavy', 'critical')),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'under_review', 'verified', 'in_progress', 'resolved', 'rejected', 'duplicate')
  ),
  verification_status TEXT NOT NULL DEFAULT 'community_reported' CHECK (
    verification_status IN ('community_reported', 'officially_verified', 'rejected')
  ),
  duplicate_of_report_id UUID REFERENCES public.waterlogging_reports(id) ON DELETE SET NULL,
  photo_url TEXT DEFAULT '',
  confirmations_count INTEGER NOT NULL DEFAULT 0,
  reported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Isolates sensitive reporter phone numbers behind strict owner/staff/admin RLS
CREATE TABLE IF NOT EXISTS public.report_private_details (
  report_id UUID PRIMARY KEY REFERENCES public.waterlogging_reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_mobile TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.report_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.waterlogging_reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_still_accurate BOOLEAN NOT NULL DEFAULT true,
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (report_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 4. RESPONDERS, LIVE HELP REQUESTS, ASSIGNMENTS & LIVE GPS TRACKING
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.responders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Civic Drainage & Flood Response',
  unit_code TEXT NOT NULL DEFAULT '',
  protected_contact_ref TEXT NOT NULL DEFAULT '',
  is_approved BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT false,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.help_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code TEXT NOT NULL UNIQUE DEFAULT '',
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requester_name TEXT NOT NULL,
  requester_mobile TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'urban' CHECK (location_type IN ('urban', 'rural')),
  ward_number INTEGER,
  village_name TEXT DEFAULT '',
  locality TEXT NOT NULL,
  landmark TEXT DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  category TEXT NOT NULL CHECK (
    category IN (
      'severe_waterlogging',
      'road_blockage',
      'stranded_residents',
      'medical_assistance',
      'elderly_disabled_assistance',
      'rescue_assistance',
      'other_civic_emergency'
    )
  ),
  description TEXT NOT NULL,
  photo_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN (
      'submitted',
      'received',
      'under_verification',
      'forwarded',
      'assigned',
      'dispatched',
      'in_progress',
      'resolved',
      'cancelled'
    )
  ),
  assigned_department TEXT DEFAULT '',
  assigned_responder_id UUID REFERENCES public.responders(id) ON DELETE SET NULL,
  estimated_arrival_minutes INTEGER CHECK (estimated_arrival_minutes IS NULL OR estimated_arrival_minutes >= 0),
  eta_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.responder_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  help_request_id UUID NOT NULL REFERENCES public.help_requests(id) ON DELETE CASCADE,
  responder_id UUID NOT NULL REFERENCES public.responders(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assignment_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    assignment_status IN ('pending', 'accepted', 'rejected', 'completed')
  ),
  responder_eta_minutes INTEGER,
  notes TEXT DEFAULT '',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.responder_location_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL UNIQUE REFERENCES public.responder_assignments(id) ON DELETE CASCADE,
  responder_id UUID NOT NULL REFERENCES public.responders(id) ON DELETE CASCADE,
  help_request_id UUID NOT NULL REFERENCES public.help_requests(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy_meters DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  is_sharing BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. STATUS HISTORY, NOTIFICATIONS, EMERGENCY CONTACTS & AUDIT LOGS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('report', 'help_request')),
  entity_id UUID NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changer_role TEXT DEFAULT 'system',
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_scope TEXT NOT NULL DEFAULT 'user' CHECK (target_scope IN ('user', 'all', 'ward', 'village')),
  target_ward INTEGER,
  target_village TEXT,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL,
  body_hi TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'status_update' CHECK (
    type IN (
      'status_update',
      'waterlogging_alert',
      'rainfall_warning',
      'road_closure',
      'resolved',
      'announcement'
    )
  ),
  related_entity_type TEXT,
  related_entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_reads (
  notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (
    category IN ('unified', 'police', 'ambulance', 'fire', 'disaster', 'municipal', 'electricity', 'helpline')
  ),
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. INDEXES FOR PERFORMANCE
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_reports_status_severity ON public.waterlogging_reports(status, severity);
CREATE INDEX IF NOT EXISTS idx_reports_locality ON public.waterlogging_reports(locality);
CREATE INDEX IF NOT EXISTS idx_reports_ward ON public.waterlogging_reports(ward_number);
CREATE INDEX IF NOT EXISTS idx_reports_village ON public.waterlogging_reports(village_name);
CREATE INDEX IF NOT EXISTS idx_reports_created ON public.waterlogging_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_help_user ON public.help_requests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_help_status ON public.help_requests(status);
CREATE INDEX IF NOT EXISTS idx_assignments_responder ON public.responder_assignments(responder_id, assignment_status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_history_entity ON public.status_history(entity_type, entity_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. SECURITY HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid() AND is_suspended = false),
    'user'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('admin', 'municipal_staff');
$$;

CREATE OR REPLACE FUNCTION public.current_responder_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id
  FROM public.responders r
  JOIN public.profiles p ON p.id = r.user_id
  WHERE r.user_id = auth.uid()
    AND r.is_approved = true
    AND p.is_suspended = false
    AND p.role IN ('responder', 'admin')
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 8. TRIGGERS: AUTO-PROFILE, CODE GENERATION, SECURITY GUARDS, AUDIT & NOTIFY
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    mobile,
    email,
    preferred_language,
    district,
    location_type,
    ward_number,
    village_name,
    gram_panchayat,
    block_name,
    locality,
    pin_code
  )
  VALUES (
    NEW.id,
    'user', -- Always force 'user' on public signup; admin/staff/responder must be provisioned securely
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'mobile', NEW.phone, ''),
    COALESCE(NEW.email, ''),
    CASE WHEN NEW.raw_user_meta_data->>'preferred_language' = 'hi' THEN 'hi' ELSE 'en' END,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'district', ''), 'Jabalpur'),
    CASE WHEN NEW.raw_user_meta_data->>'location_type' = 'rural' THEN 'rural' ELSE 'urban' END,
    NULLIF(NEW.raw_user_meta_data->>'ward_number', '')::INTEGER,
    COALESCE(NEW.raw_user_meta_data->>'village_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'gram_panchayat', ''),
    COALESCE(NEW.raw_user_meta_data->>'block_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'locality', ''),
    COALESCE(NEW.raw_user_meta_data->>'pin_code', '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
      RAISE EXCEPTION 'Only administrators may modify account roles or suspension state.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_fields();

CREATE OR REPLACE FUNCTION public.generate_report_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.report_code IS NULL OR NEW.report_code = '' THEN
    NEW.report_code := 'JA-RPT-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 5));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_report_code ON public.waterlogging_reports;
CREATE TRIGGER trg_report_code
  BEFORE INSERT ON public.waterlogging_reports
  FOR EACH ROW EXECUTE FUNCTION public.generate_report_code();

CREATE OR REPLACE FUNCTION public.generate_request_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.request_code IS NULL OR NEW.request_code = '' THEN
    NEW.request_code := 'JA-HLP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 5));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_request_code ON public.help_requests;
CREATE TRIGGER trg_request_code
  BEFORE INSERT ON public.help_requests
  FOR EACH ROW EXECUTE FUNCTION public.generate_request_code();

CREATE OR REPLACE FUNCTION public.prevent_self_report_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner UUID;
BEGIN
  SELECT user_id INTO v_owner FROM public.waterlogging_reports WHERE id = NEW.report_id;
  IF v_owner IS NOT NULL AND v_owner = NEW.user_id THEN
    RAISE EXCEPTION 'Users cannot confirm or verify their own waterlogging report.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_verify ON public.report_verifications;
CREATE TRIGGER trg_prevent_self_verify
  BEFORE INSERT ON public.report_verifications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_self_report_verification();

CREATE OR REPLACE FUNCTION public.sync_report_confirmations_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_report_id UUID;
BEGIN
  v_report_id := COALESCE(NEW.report_id, OLD.report_id);
  UPDATE public.waterlogging_reports
  SET confirmations_count = (
    SELECT count(*) FROM public.report_verifications
    WHERE report_id = v_report_id AND is_still_accurate = true
  )
  WHERE id = v_report_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_report_confirmations ON public.report_verifications;
CREATE TRIGGER trg_sync_report_confirmations
  AFTER INSERT OR UPDATE OR DELETE ON public.report_verifications
  FOR EACH ROW EXECUTE FUNCTION public.sync_report_confirmations_count();

CREATE OR REPLACE FUNCTION public.on_report_created_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
  VALUES ('report', NEW.id, NULL, NEW.status, NEW.user_id, 'user', 'Waterlogging report submitted');

  IF NEW.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
    )
    VALUES (
      NEW.user_id,
      'user',
      'Report Recorded: ' || NEW.report_code,
      'रिपोर्ट दर्ज की गई: ' || NEW.report_code,
      'Your waterlogging report for ' || NEW.locality || ' has been recorded.',
      NEW.locality || ' के लिए आपकी जलभराव रिपोर्ट दर्ज कर ली गई है।',
      'status_update',
      'report',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_report_created_history ON public.waterlogging_reports;
CREATE TRIGGER trg_report_created_history
  AFTER INSERT ON public.waterlogging_reports
  FOR EACH ROW EXECUTE FUNCTION public.on_report_created_history();

CREATE OR REPLACE FUNCTION public.on_help_request_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
  VALUES ('help_request', NEW.id, NULL, NEW.status, NEW.user_id, 'user', 'Civic help request submitted');

  INSERT INTO public.notifications (
    user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
  )
  VALUES (
    NEW.user_id,
    'user',
    'Help Request Recorded: ' || NEW.request_code,
    'सहायता अनुरोध दर्ज: ' || NEW.request_code,
    'Your help request at ' || NEW.locality || ' has been recorded. Assistance has not yet been assigned.',
    NEW.locality || ' के लिए आपका सहायता अनुरोध दर्ज किया गया है। अभी सहायता टीम आवंटित नहीं हुई है।',
    'status_update',
    'help_request',
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_help_created ON public.help_requests;
CREATE TRIGGER trg_help_created
  AFTER INSERT ON public.help_requests
  FOR EACH ROW EXECUTE FUNCTION public.on_help_request_created();

-- ----------------------------------------------------------------------------
-- 9. BACKEND RPCS FOR ROLE-VERIFIED WORKFLOWS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.verify_or_update_report(
  p_report_id UUID,
  p_status TEXT,
  p_verification_status TEXT,
  p_duplicate_of UUID DEFAULT NULL,
  p_note TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_status TEXT;
  v_owner UUID;
  v_code TEXT;
  v_locality TEXT;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'Unauthorized: only municipal staff or administrators may update official report status.';
  END IF;

  SELECT status, user_id, report_code, locality
  INTO v_old_status, v_owner, v_code, v_locality
  FROM public.waterlogging_reports
  WHERE id = p_report_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report not found.';
  END IF;

  UPDATE public.waterlogging_reports
  SET
    status = p_status,
    verification_status = p_verification_status,
    duplicate_of_report_id = p_duplicate_of,
    updated_at = now()
  WHERE id = p_report_id;

  INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
  VALUES ('report', p_report_id, v_old_status, p_status, auth.uid(), public.current_user_role(), COALESCE(p_note, ''));

  INSERT INTO public.admin_audit_logs (actor_id, actor_role, action, target_table, target_id, details)
  VALUES (
    auth.uid(),
    public.current_user_role(),
    'update_report_status',
    'waterlogging_reports',
    p_report_id,
    jsonb_build_object('old_status', v_old_status, 'new_status', p_status, 'verification_status', p_verification_status, 'note', p_note)
  );

  IF v_owner IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
    )
    VALUES (
      v_owner,
      'user',
      'Report Update: ' || v_code,
      'रिपोर्ट अपडेट: ' || v_code,
      'Your report in ' || v_locality || ' is now marked as: ' || p_status || '.',
      v_locality || ' की आपकी रिपोर्ट की स्थिति अब: ' || p_status || ' है।',
      CASE WHEN p_status = 'resolved' THEN 'resolved' ELSE 'status_update' END,
      'report',
      p_report_id
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_responder_to_help_request(
  p_help_request_id UUID,
  p_responder_id UUID,
  p_department TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assignment_id UUID;
  v_old_status TEXT;
  v_requester UUID;
  v_req_code TEXT;
  v_responder_user UUID;
  v_responder_name TEXT;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'Unauthorized: only municipal staff or administrators may assign responders.';
  END IF;

  SELECT status, user_id, request_code
  INTO v_old_status, v_requester, v_req_code
  FROM public.help_requests
  WHERE id = p_help_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Help request not found.';
  END IF;

  SELECT user_id, full_name INTO v_responder_user, v_responder_name
  FROM public.responders
  WHERE id = p_responder_id AND is_approved = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approved responder not found.';
  END IF;

  UPDATE public.help_requests
  SET
    status = 'assigned',
    assigned_responder_id = p_responder_id,
    assigned_department = COALESCE(NULLIF(p_department, ''), 'Civic Response Unit'),
    updated_at = now()
  WHERE id = p_help_request_id;

  INSERT INTO public.responder_assignments (help_request_id, responder_id, assigned_by, assignment_status, notes)
  VALUES (p_help_request_id, p_responder_id, auth.uid(), 'pending', COALESCE(p_note, ''))
  RETURNING id INTO v_assignment_id;

  INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
  VALUES (
    'help_request',
    p_help_request_id,
    v_old_status,
    'assigned',
    auth.uid(),
    public.current_user_role(),
    'Assigned to responder: ' || v_responder_name
  );

  INSERT INTO public.admin_audit_logs (actor_id, actor_role, action, target_table, target_id, details)
  VALUES (
    auth.uid(),
    public.current_user_role(),
    'assign_responder',
    'help_requests',
    p_help_request_id,
    jsonb_build_object('responder_id', p_responder_id, 'department', p_department)
  );

  INSERT INTO public.notifications (
    user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
  )
  VALUES
  (
    v_requester,
    'user',
    'Assistance Assigned: ' || v_req_code,
    'सहायता आवंटित: ' || v_req_code,
    'Responder ' || v_responder_name || ' has been assigned to your request and notified.',
    'आपके अनुरोध के लिए रिस्पॉन्डर ' || v_responder_name || ' को आवंटित किया गया है।',
    'status_update',
    'help_request',
    p_help_request_id
  ),
  (
    v_responder_user,
    'user',
    'New Assignment: ' || v_req_code,
    'नया कार्य आवंटन: ' || v_req_code,
    'You have been assigned to help request ' || v_req_code || '. Open Responder Console to review and respond.',
    'आपको सहायता अनुरोध ' || v_req_code || ' सौंपा गया है। कृपया रिस्पॉन्डर डैशबोर्ड खोलें।',
    'status_update',
    'help_request',
    p_help_request_id
  );

  RETURN v_assignment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_to_assignment(
  p_assignment_id UUID,
  p_accept BOOLEAN,
  p_eta_minutes INTEGER DEFAULT NULL,
  p_note TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_responder_id UUID;
  v_req_id UUID;
  v_req_user UUID;
  v_req_code TEXT;
  v_old_status TEXT;
BEGIN
  v_responder_id := public.current_responder_id();
  IF v_responder_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: active approved responder account required.';
  END IF;

  SELECT ra.help_request_id, hr.user_id, hr.request_code, hr.status
  INTO v_req_id, v_req_user, v_req_code, v_old_status
  FROM public.responder_assignments ra
  JOIN public.help_requests hr ON hr.id = ra.help_request_id
  WHERE ra.id = p_assignment_id AND ra.responder_id = v_responder_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assignment not found for this responder.';
  END IF;

  IF p_accept THEN
    UPDATE public.responder_assignments
    SET
      assignment_status = 'accepted',
      responder_eta_minutes = p_eta_minutes,
      notes = COALESCE(NULLIF(p_note, ''), notes),
      responded_at = now()
    WHERE id = p_assignment_id;

    UPDATE public.help_requests
    SET
      status = 'dispatched',
      estimated_arrival_minutes = p_eta_minutes,
      eta_updated_at = CASE WHEN p_eta_minutes IS NOT NULL THEN now() ELSE eta_updated_at END,
      updated_at = now()
    WHERE id = v_req_id;

    INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
    VALUES ('help_request', v_req_id, v_old_status, 'dispatched', auth.uid(), 'responder', COALESCE(p_note, 'Responder accepted and dispatched'));

    INSERT INTO public.notifications (
      user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
    )
    VALUES (
      v_req_user,
      'user',
      'Team Dispatched: ' || v_req_code,
      'टीम रवाना हुई: ' || v_req_code,
      'Your assigned responder accepted the request and is on the way.',
      'आवंटित रिस्पॉन्डर ने अनुरोध स्वीकार कर लिया है और रवाना हो रहे हैं।',
      'status_update',
      'help_request',
      v_req_id
    );
  ELSE
    UPDATE public.responder_assignments
    SET assignment_status = 'rejected', notes = COALESCE(p_note, ''), responded_at = now()
    WHERE id = p_assignment_id;

    UPDATE public.help_requests
    SET status = 'forwarded', assigned_responder_id = NULL, estimated_arrival_minutes = NULL, updated_at = now()
    WHERE id = v_req_id;

    INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
    VALUES ('help_request', v_req_id, v_old_status, 'forwarded', auth.uid(), 'responder', COALESCE(p_note, 'Responder declined assignment; returned for reassignment'));
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_help_request_status(
  p_help_request_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT '',
  p_eta_minutes INTEGER DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_status TEXT;
  v_req_user UUID;
  v_req_code TEXT;
  v_assigned_resp UUID;
  v_my_resp UUID;
  v_role TEXT;
BEGIN
  v_role := public.current_user_role();
  v_my_resp := public.current_responder_id();

  SELECT status, user_id, request_code, assigned_responder_id
  INTO v_old_status, v_req_user, v_req_code, v_assigned_resp
  FROM public.help_requests
  WHERE id = p_help_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Help request not found.';
  END IF;

  IF NOT (
    public.is_staff_or_admin()
    OR (v_my_resp IS NOT NULL AND v_assigned_resp = v_my_resp AND p_new_status IN ('dispatched', 'in_progress', 'resolved'))
  ) THEN
    RAISE EXCEPTION 'Unauthorized to change this help request status.';
  END IF;

  UPDATE public.help_requests
  SET
    status = p_new_status,
    estimated_arrival_minutes = COALESCE(p_eta_minutes, estimated_arrival_minutes),
    eta_updated_at = CASE WHEN p_eta_minutes IS NOT NULL THEN now() ELSE eta_updated_at END,
    updated_at = now()
  WHERE id = p_help_request_id;

  IF p_new_status = 'resolved' THEN
    UPDATE public.responder_assignments
    SET assignment_status = 'completed', completed_at = now()
    WHERE help_request_id = p_help_request_id AND assignment_status = 'accepted';

    UPDATE public.responder_location_updates
    SET is_sharing = false, updated_at = now()
    WHERE help_request_id = p_help_request_id;
  END IF;

  INSERT INTO public.status_history (entity_type, entity_id, old_status, new_status, changed_by, changer_role, note)
  VALUES ('help_request', p_help_request_id, v_old_status, p_new_status, auth.uid(), v_role, COALESCE(p_note, ''));

  INSERT INTO public.notifications (
    user_id, target_scope, title_en, title_hi, body_en, body_hi, type, related_entity_type, related_entity_id
  )
  VALUES (
    v_req_user,
    'user',
    'Help Status Updated: ' || v_req_code,
    'सहायता स्थिति अपडेट: ' || v_req_code,
    'Your help request status is now: ' || p_new_status || '.',
    'आपके सहायता अनुरोध की स्थिति अब: ' || p_new_status || ' है।',
    CASE WHEN p_new_status = 'resolved' THEN 'resolved' ELSE 'status_update' END,
    'help_request',
    p_help_request_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_manage_user(
  p_target_user_id UUID,
  p_role TEXT,
  p_is_suspended BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: administrator role required.';
  END IF;

  UPDATE public.profiles
  SET role = p_role, is_suspended = p_is_suspended, updated_at = now()
  WHERE id = p_target_user_id;

  IF p_role = 'responder' THEN
    INSERT INTO public.responders (user_id, full_name, is_approved, approved_by)
    SELECT id, COALESCE(NULLIF(full_name, ''), email), true, auth.uid()
    FROM public.profiles WHERE id = p_target_user_id
    ON CONFLICT (user_id) DO UPDATE SET is_approved = true, approved_by = auth.uid(), updated_at = now();
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, actor_role, action, target_table, target_id, details)
  VALUES (auth.uid(), 'admin', 'manage_user', 'profiles', p_target_user_id, jsonb_build_object('role', p_role, 'is_suspended', p_is_suspended));
END;
$$;

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.localities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_saved_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waterlogging_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.help_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responder_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responder_location_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public geographical directory & verified emergency contacts (read by all; edited by staff/admin)
CREATE POLICY "Public read wards" ON public.wards FOR SELECT USING (true);
CREATE POLICY "Staff manage wards" ON public.wards FOR ALL USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "Public read villages" ON public.villages FOR SELECT USING (true);
CREATE POLICY "Staff manage villages" ON public.villages FOR ALL USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "Public read localities" ON public.localities FOR SELECT USING (true);
CREATE POLICY "Staff manage localities" ON public.localities FOR ALL USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "Public read emergency_contacts" ON public.emergency_contacts FOR SELECT USING (true);
CREATE POLICY "Admin manage emergency_contacts" ON public.emergency_contacts FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Profiles: users read/update only their own; staff/admin read all
CREATE POLICY "Users read own profile or staff" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_staff_or_admin());
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admin update profiles" ON public.profiles
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Saved locations: strictly owner-only
CREATE POLICY "Owner manage saved_locations" ON public.user_saved_locations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Waterlogging reports: public read (NO PII columns in this table); authenticated insert; owner or staff update
CREATE POLICY "Public read waterlogging_reports" ON public.waterlogging_reports
  FOR SELECT USING (true);
CREATE POLICY "Authenticated insert waterlogging_reports" ON public.waterlogging_reports
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);
CREATE POLICY "Staff update waterlogging_reports" ON public.waterlogging_reports
  FOR UPDATE USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

-- Private report contact details: owner or staff/admin only
CREATE POLICY "Owner or staff read report_private_details" ON public.report_private_details
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff_or_admin());
CREATE POLICY "Owner insert report_private_details" ON public.report_private_details
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Community confirmations: public read, authenticated non-owner insert
CREATE POLICY "Public read report_verifications" ON public.report_verifications
  FOR SELECT USING (true);
CREATE POLICY "Authenticated insert report_verifications" ON public.report_verifications
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Responders: staff/admin/self read; staff/admin manage; responder update own availability
CREATE POLICY "Staff or self read responders" ON public.responders
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff_or_admin() OR id IN (
    SELECT assigned_responder_id FROM public.help_requests WHERE user_id = auth.uid()
  ));
CREATE POLICY "Admin manage responders" ON public.responders
  FOR ALL USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());
CREATE POLICY "Responder toggle own availability" ON public.responders
  FOR UPDATE USING (auth.uid() = user_id AND is_approved = true) WITH CHECK (auth.uid() = user_id AND is_approved = true);

-- Help requests: strictly requester, assigned responder, municipal_staff, admin
CREATE POLICY "Authorized read help_requests" ON public.help_requests
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_staff_or_admin()
    OR (assigned_responder_id IS NOT NULL AND assigned_responder_id = public.current_responder_id())
  );
CREATE POLICY "Authenticated insert help_requests" ON public.help_requests
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);
CREATE POLICY "Staff update help_requests" ON public.help_requests
  FOR UPDATE USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

-- Responder assignments
CREATE POLICY "Authorized read responder_assignments" ON public.responder_assignments
  FOR SELECT USING (
    public.is_staff_or_admin()
    OR responder_id = public.current_responder_id()
    OR help_request_id IN (SELECT id FROM public.help_requests WHERE user_id = auth.uid())
  );
CREATE POLICY "Staff manage responder_assignments" ON public.responder_assignments
  FOR ALL USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());

-- Responder GPS location updates: ONLY responder themselves, staff/admin, OR requester while actively sharing
CREATE POLICY "Authorized read responder_location_updates" ON public.responder_location_updates
  FOR SELECT USING (
    public.is_staff_or_admin()
    OR responder_id = public.current_responder_id()
    OR (
      is_sharing = true
      AND help_request_id IN (
        SELECT id FROM public.help_requests
        WHERE user_id = auth.uid() AND status IN ('assigned', 'dispatched', 'in_progress')
      )
    )
  );
CREATE POLICY "Responder upsert own location" ON public.responder_location_updates
  FOR ALL USING (responder_id = public.current_responder_id())
  WITH CHECK (responder_id = public.current_responder_id());

-- Status history: report history public; help_request history restricted to authorized participants
CREATE POLICY "Read authorized status_history" ON public.status_history
  FOR SELECT USING (
    entity_type = 'report'
    OR public.is_staff_or_admin()
    OR entity_id IN (
      SELECT id FROM public.help_requests
      WHERE user_id = auth.uid() OR assigned_responder_id = public.current_responder_id()
    )
  );

-- Notifications: personal + matching scope broadcasts
CREATE POLICY "Read own or scoped notifications" ON public.notifications
  FOR SELECT USING (
    public.is_staff_or_admin()
    OR user_id = auth.uid()
    OR target_scope = 'all'
    OR (target_scope = 'ward' AND target_ward = (SELECT ward_number FROM public.profiles WHERE id = auth.uid()))
    OR (target_scope = 'village' AND target_village = (SELECT village_name FROM public.profiles WHERE id = auth.uid()))
  );
CREATE POLICY "Staff insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (public.is_staff_or_admin());
CREATE POLICY "User mark own notification read" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Owner manage notification_reads" ON public.notification_reads
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Audit logs: admin & staff only
CREATE POLICY "Staff read audit_logs" ON public.admin_audit_logs
  FOR SELECT USING (public.is_staff_or_admin());

-- ----------------------------------------------------------------------------
-- 11. STORAGE BUCKETS & POLICIES (Images <= 5MB, JPG/PNG/WebP only)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('incident-photos', 'incident-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read incident photos" ON storage.objects
  FOR SELECT USING (bucket_id IN ('incident-photos', 'avatars'));

CREATE POLICY "Authenticated upload own folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('incident-photos', 'avatars')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owner delete own photo" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('incident-photos', 'avatars')
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ----------------------------------------------------------------------------
-- 12. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.waterlogging_reports,
  public.help_requests,
  public.responder_location_updates,
  public.notifications,
  public.status_history;
