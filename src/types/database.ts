export type Language = 'en' | 'hi';

export type UserRole = 'user' | 'admin' | 'municipal_staff' | 'responder';

export type LocationType = 'urban' | 'rural';

export type SeverityLevel = 'minor' | 'moderate' | 'heavy' | 'critical';

export type ReportStatus =
  | 'submitted'
  | 'under_review'
  | 'verified'
  | 'in_progress'
  | 'resolved'
  | 'rejected'
  | 'duplicate';

export type VerificationStatus = 'community_reported' | 'officially_verified' | 'rejected';

export type HelpCategory =
  | 'severe_waterlogging'
  | 'road_blockage'
  | 'stranded_residents'
  | 'medical_assistance'
  | 'elderly_disabled_assistance'
  | 'rescue_assistance'
  | 'other_civic_emergency';

export type HelpStatus =
  | 'submitted'
  | 'received'
  | 'under_verification'
  | 'forwarded'
  | 'assigned'
  | 'dispatched'
  | 'in_progress'
  | 'resolved'
  | 'cancelled';

export type AssignmentStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export interface NotificationPrefs {
  in_app: boolean;
  push: boolean;
  status_updates: boolean;
  waterlogging_alerts: boolean;
  rainfall_warnings: boolean;
  road_closures: boolean;
  resolved_updates: boolean;
}

export interface PrivacyPrefs {
  hide_name_on_public_reports: boolean;
  allow_gps_autofill: boolean;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  mobile: string;
  email: string;
  avatar_url: string;
  preferred_language: Language;
  district: string;
  location_type: LocationType;
  ward_number: number | null;
  village_name: string;
  gram_panchayat: string;
  block_name: string;
  locality: string;
  street_road: string;
  landmark: string;
  pin_code: string;
  residential_address: string;
  is_suspended: boolean;
  notification_prefs: NotificationPrefs;
  privacy_prefs: PrivacyPrefs;
  created_at: string;
  updated_at: string;
}

export interface Ward {
  id: string;
  ward_number: number;
  ward_name_en: string;
  ward_name_hi: string;
  zone_name: string;
  is_verified: boolean;
  updated_at: string;
}

export interface Village {
  id: string;
  village_name_en: string;
  village_name_hi: string;
  gram_panchayat: string;
  block_name: string;
  tehsil: string;
  pin_code: string;
  latitude: number | null;
  longitude: number | null;
  is_verified: boolean;
}

export interface Locality {
  id: string;
  name_en: string;
  name_hi: string;
  location_type: LocationType;
  ward_id: string | null;
  block_name: string;
  pin_code: string;
  latitude: number;
  longitude: number;
  is_verified: boolean;
  is_active: boolean;
}

export interface UserSavedLocation {
  id: string;
  user_id: string;
  label: string;
  location_type: LocationType;
  ward_number: number | null;
  village_name: string;
  gram_panchayat: string;
  block_name: string;
  locality: string;
  landmark: string;
  pin_code: string;
  latitude: number | null;
  longitude: number | null;
  is_primary: boolean;
  alerts_enabled: boolean;
  created_at: string;
}

export interface WaterloggingReport {
  id: string;
  report_code: string;
  user_id: string | null;
  reporter_display_name: string;
  location_type: LocationType;
  ward_number: number | null;
  village_name: string;
  locality: string;
  street_road: string;
  landmark: string;
  latitude: number;
  longitude: number;
  description: string;
  severity: SeverityLevel;
  status: ReportStatus;
  verification_status: VerificationStatus;
  duplicate_of_report_id: string | null;
  photo_url: string;
  confirmations_count: number;
  reported_at: string;
  created_at: string;
  updated_at: string;
}

export interface HelpRequest {
  id: string;
  request_code: string;
  user_id: string;
  requester_name: string;
  requester_mobile: string;
  location_type: LocationType;
  ward_number: number | null;
  village_name: string;
  locality: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  category: HelpCategory;
  description: string;
  photo_url: string;
  status: HelpStatus;
  assigned_department: string;
  assigned_responder_id: string | null;
  estimated_arrival_minutes: number | null;
  eta_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Responder {
  id: string;
  user_id: string;
  full_name: string;
  department: string;
  unit_code: string;
  protected_contact_ref: string;
  is_approved: boolean;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResponderAssignment {
  id: string;
  help_request_id: string;
  responder_id: string;
  assigned_by: string | null;
  assignment_status: AssignmentStatus;
  responder_eta_minutes: number | null;
  notes: string;
  assigned_at: string;
  responded_at: string | null;
  completed_at: string | null;
  help_requests?: HelpRequest;
}

export interface ResponderLocationUpdate {
  id: string;
  assignment_id: string;
  responder_id: string;
  help_request_id: string;
  latitude: number;
  longitude: number;
  accuracy_meters: number | null;
  heading: number | null;
  speed: number | null;
  is_sharing: boolean;
  updated_at: string;
}

export interface StatusHistoryEntry {
  id: string;
  entity_type: 'report' | 'help_request';
  entity_id: string;
  old_status: string | null;
  new_status: string;
  changed_by: string | null;
  changer_role: string;
  note: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string | null;
  target_scope: 'user' | 'all' | 'ward' | 'village';
  target_ward: number | null;
  target_village: string | null;
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
  type: 'status_update' | 'waterlogging_alert' | 'rainfall_warning' | 'road_closure' | 'resolved' | 'announcement';
  related_entity_type: string | null;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface EmergencyContact {
  id: string;
  category: 'unified' | 'police' | 'ambulance' | 'fire' | 'disaster' | 'municipal' | 'electricity' | 'helpline';
  name_en: string;
  name_hi: string;
  phone_number: string;
  description_en: string;
  description_hi: string;
  is_verified: boolean;
  sort_order: number;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface WeatherData {
  temperatureC: number;
  precipitationMm: number;
  rainMm: number;
  windKmh: number;
  humidityPct: number;
  weatherCode: number;
  conditionEn: string;
  conditionHi: string;
  isHeavyRain: boolean;
  next24hMaxRainProb: number;
  next24hTotalRainMm: number;
  fetchedAt: string;
  sourceName: string;
}
