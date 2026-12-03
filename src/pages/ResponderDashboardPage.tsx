import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  PhoneCall,
  Radio,
  ShieldAlert,
  Truck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { HelpStatusBadge } from '../components/StatusBadge';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import { requireSupabase, supabase } from '../lib/supabase';
import type { Responder, ResponderAssignment } from '../types/database';

export const ResponderDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [responder, setResponder] = useState<Responder | null>(null);
  const [assignments, setAssignments] = useState<ResponderAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [etaMap, setEtaMap] = useState<Record<string, string>>({});
  const [sharingAssignmentId, setSharingAssignmentId] = useState<string | null>(null);
  const [lastGps, setLastGps] = useState<{ lat: number; lng: number; updatedAt: string } | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const loadResponderData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data: resp } = await supabase
      .from('responders')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    const loadedResp = (resp as Responder | null) ?? null;
    setResponder(loadedResp);

    if (loadedResp) {
      const { data: assignData } = await supabase
        .from('responder_assignments')
        .select('*, help_requests(*)')
        .eq('responder_id', loadedResp.id)
        .order('assigned_at', { ascending: false });
      setAssignments((assignData as ResponderAssignment[]) ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadResponderData();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [loadResponderData]);

  const toggleAvailability = async () => {
    if (!responder || !supabase) return;
    try {
      const { error } = await supabase
        .from('responders')
        .update({ is_available: !responder.is_available })
        .eq('id', responder.id);
      if (error) throw error;
      setResponder({ ...responder, is_available: !responder.is_available });
      notify('success', t.profile.savedSuccess);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleRespond = async (assignment: ResponderAssignment, accept: boolean) => {
    try {
      const client = requireSupabase();
      const rawEta = etaMap[assignment.id];
      const etaMinutes = rawEta && Number(rawEta) > 0 ? Math.round(Number(rawEta)) : null;

      const { error } = await client.rpc('respond_to_assignment', {
        p_assignment_id: assignment.id,
        p_accept: accept,
        p_eta_minutes: accept ? etaMinutes : null,
        p_note: accept ? 'Accepted via Responder Console' : 'Declined via Responder Console',
      });
      if (error) throw error;
      notify(
        'success',
        accept
          ? language === 'hi'
            ? 'कार्य स्वीकार किया गया और रवाना स्थिति अपडेट हुई।'
            : 'Assignment accepted & dispatched.'
          : language === 'hi'
          ? 'कार्य अस्वीकार किया गया।'
          : 'Assignment declined.'
      );
      await loadResponderData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const stopGpsSharing = async (assignment?: ResponderAssignment) => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    const targetId = assignment?.id || sharingAssignmentId;
    setSharingAssignmentId(null);

    if (targetId && responder && supabase) {
      await supabase
        .from('responder_location_updates')
        .update({ is_sharing: false, updated_at: new Date().toISOString() })
        .eq('assignment_id', targetId)
        .eq('responder_id', responder.id);
    }
  };

  const startGpsSharing = (assignment: ResponderAssignment) => {
    if (!responder || !navigator.geolocation) {
      notify('error', 'Browser geolocation is unavailable.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setSharingAssignmentId(assignment.id);

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        if (!supabase || !responder) return;
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const nowIso = new Date().toISOString();
        setLastGps({ lat, lng, updatedAt: nowIso });

        await supabase.from('responder_location_updates').upsert(
          {
            assignment_id: assignment.id,
            responder_id: responder.id,
            help_request_id: assignment.help_request_id,
            latitude: lat,
            longitude: lng,
            accuracy_meters: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null,
            heading: pos.coords.heading ?? null,
            speed: pos.coords.speed ?? null,
            is_sharing: true,
            updated_at: nowIso,
          },
          { onConflict: 'assignment_id' }
        );
      },
      (err) => {
        notify('error', err.message || 'Location permission denied.');
        void stopGpsSharing(assignment);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const handleStatusUpdate = async (
    assignment: ResponderAssignment,
    nextStatus: 'in_progress' | 'resolved'
  ) => {
    try {
      const client = requireSupabase();
      if (nextStatus === 'resolved') {
        await stopGpsSharing(assignment);
      }
      const { error } = await client.rpc('update_help_request_status', {
        p_help_request_id: assignment.help_request_id,
        p_new_status: nextStatus,
        p_note:
          nextStatus === 'resolved'
            ? 'Marked resolved by assigned responder'
            : 'Responder arrived / assistance in progress',
        p_eta_minutes: null,
      });
      if (error) throw error;
      notify('success', t.helpTimeline[nextStatus]);
      await loadResponderData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
              {t.responder.title}
            </h1>
            <p className="text-sm text-[#64748B] mt-1">{t.responder.subtitle}</p>
          </div>

          {responder && responder.is_approved && (
            <button
              type="button"
              onClick={() => void toggleAvailability()}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
                responder.is_available
                  ? 'bg-[#20A779] border-[#20A779] text-white'
                  : 'bg-white border-[#E8EDF4] text-[#64748B]'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>
                {responder.is_available ? t.responder.available : t.responder.unavailable}
              </span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl bg-white border border-[#E8EDF4] animate-pulse" />
        ) : !responder || !responder.is_approved ? (
          <div className="rounded-2xl border border-[#E7B93E] bg-[#E7B93E]/15 p-6 flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-[#9A4704] shrink-0" />
            <div>
              <h2 className="font-display font-bold text-base text-[#7A5B00]">
                {t.responder.notApproved}
              </h2>
              <p className="text-xs text-[#7A5B00] mt-1">
                {language === 'hi'
                  ? 'केवल स्वीकृत और प्रावधानित रिस्पॉन्डर खाते ही असाइन किए गए अनुरोध देख सकते हैं।'
                  : 'Only administrator-approved responder accounts can receive assignments and share live GPS.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] px-4 py-3 text-xs text-[#64748B]">
              {t.responder.gpsPermissionNote}
            </div>

            {assignments.length === 0 ? (
              <EmptyState
                icon={<Truck className="w-6 h-6" />}
                title={t.responder.noAssignments}
              />
            ) : (
              <div className="space-y-4">
                {assignments.map((a) => {
                  const req = a.help_requests;
                  if (!req) return null;
                  const isSharing = sharingAssignmentId === a.id;

                  return (
                    <div
                      key={a.id}
                      className="rounded-2xl bg-white border border-[#E8EDF4] p-5 sm:p-6 shadow-card space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8EDF4] pb-4">
                        <div>
                          <div className="text-xs font-bold text-[#2878F0]">
                            {req.request_code} • {a.assignment_status.toUpperCase()}
                          </div>
                          <h2 className="font-display text-lg font-bold text-[#0B1730] mt-0.5">
                            {t.helpCategories[req.category]} — {req.locality}
                          </h2>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {req.location_type === 'urban'
                              ? req.ward_number
                                ? `Ward ${req.ward_number}`
                                : 'Urban'
                              : req.village_name}
                            {req.landmark ? ` • ${req.landmark}` : ''}
                          </p>
                        </div>
                        <HelpStatusBadge status={req.status} />
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <div className="lg:col-span-6 space-y-3 text-sm">
                          <p className="text-[#182438] leading-relaxed">{req.description}</p>

                          <div className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3.5 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <div className="font-bold text-[#182438]">
                                {t.responder.protectedContact}
                              </div>
                              <div className="text-[#64748B] mt-0.5">{req.requester_name}</div>
                            </div>
                            <a
                              href={`tel:${req.requester_mobile.replace(/[^+\d]/g, '')}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1730] px-3 py-2 text-xs font-bold text-white"
                            >
                              <PhoneCall className="w-3.5 h-3.5 text-[#35C6D9]" />
                              <span>{t.emergency.callNow}</span>
                            </a>
                          </div>

                          {req.latitude && req.longitude && (
                            <a
                              href={`https://www.openstreetmap.org/directions?to=${req.latitude},${req.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2878F0] hover:underline"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              <span>
                                {language === 'hi'
                                  ? 'OpenStreetMap में नेविगेशन खोलें'
                                  : 'Open Route Navigation (OSM)'}
                              </span>
                            </a>
                          )}

                          {/* Pending Acceptance Actions */}
                          {a.assignment_status === 'pending' && (
                            <div className="pt-2 space-y-3">
                              <div>
                                <label className="block text-xs font-semibold text-[#182438] mb-1">
                                  {t.responder.etaInput}
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={240}
                                  value={etaMap[a.id] ?? ''}
                                  onChange={(e) =>
                                    setEtaMap((prev) => ({ ...prev, [a.id]: e.target.value }))
                                  }
                                  placeholder="e.g. 20"
                                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
                                />
                              </div>

                              <div className="flex flex-wrap gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => void handleRespond(a, true)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#20A779] hover:bg-[#126B4D] px-4 py-2.5 text-xs font-bold text-white transition"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>{t.responder.acceptBtn}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleRespond(a, false)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5484D]/40 text-[#9E1C20] hover:bg-[#E5484D]/10 px-4 py-2.5 text-xs font-bold transition"
                                >
                                  <XCircle className="w-4 h-4" />
                                  <span>{t.responder.rejectBtn}</span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Active Accepted Controls */}
                          {a.assignment_status === 'accepted' && req.status !== 'resolved' && (
                            <div className="pt-2 flex flex-wrap gap-2.5">
                              {!isSharing ? (
                                <button
                                  type="button"
                                  onClick={() => startGpsSharing(a)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-4 py-2.5 text-xs font-bold text-white transition"
                                >
                                  <MapPin className="w-4 h-4" />
                                  <span>{t.responder.shareGpsStart}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void stopGpsSharing(a)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5484D] px-4 py-2.5 text-xs font-bold text-white transition"
                                >
                                  <Radio className="w-4 h-4 animate-pulse" />
                                  <span>{t.responder.shareGpsStop}</span>
                                </button>
                              )}

                              {req.status === 'dispatched' && (
                                <button
                                  type="button"
                                  onClick={() => void handleStatusUpdate(a, 'in_progress')}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F08A35] px-4 py-2.5 text-xs font-bold text-white transition"
                                >
                                  <Wrench className="w-4 h-4" />
                                  <span>{t.responder.markInProgress}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => void handleStatusUpdate(a, 'resolved')}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#20A779] px-4 py-2.5 text-xs font-bold text-white transition"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{t.responder.markResolved}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-6">
                          <WaterloggingMap
                            center={
                              req.latitude && req.longitude
                                ? [req.latitude, req.longitude]
                                : JABALPUR_CENTER
                            }
                            zoom={14}
                            heightClass="h-[240px]"
                            enableClustering={false}
                            selectedPin={
                              req.latitude && req.longitude
                                ? { lat: req.latitude, lng: req.longitude, label: req.locality }
                                : null
                            }
                            responderPin={isSharing && lastGps ? lastGps : null}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
};
