import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Info,
  PhoneCall,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { HelpTrackingTimeline } from '../components/HelpTrackingTimeline';
import { HelpStatusBadge } from '../components/StatusBadge';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import { triggerBrowserPushNotification } from '../lib/notifications';
import { supabase } from '../lib/supabase';
import type {
  HelpRequest,
  Responder,
  ResponderLocationUpdate,
  StatusHistoryEntry,
} from '../types/database';

export const LiveHelpTrackerPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { notify } = useToast();

  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [responder, setResponder] = useState<Responder | null>(null);
  const [responderLoc, setResponderLoc] = useState<ResponderLocationUpdate | null>(null);
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTracker = useCallback(async () => {
    if (!supabase || !id) {
      setLoading(false);
      return;
    }
    const { data: reqData } = await supabase
      .from('help_requests')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    const loadedReq = (reqData as HelpRequest | null) ?? null;
    setRequest(loadedReq);

    if (loadedReq) {
      const [histRes, locRes] = await Promise.all([
        supabase
          .from('status_history')
          .select('*')
          .eq('entity_type', 'help_request')
          .eq('entity_id', loadedReq.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('responder_location_updates')
          .select('*')
          .eq('help_request_id', loadedReq.id)
          .eq('is_sharing', true)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      setHistory((histRes.data as StatusHistoryEntry[]) ?? []);
      setResponderLoc((locRes.data as ResponderLocationUpdate | null) ?? null);

      if (loadedReq.assigned_responder_id) {
        const { data: respData } = await supabase
          .from('responders')
          .select('*')
          .eq('id', loadedReq.assigned_responder_id)
          .maybeSingle();
        setResponder((respData as Responder | null) ?? null);
      } else {
        setResponder(null);
      }
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    void loadTracker();
    if (!supabase || !id) return;

    const channel = supabase
      .channel(`help-tracker-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'help_requests', filter: `id=eq.${id}` },
        (payload) => {
          const next = payload.new as HelpRequest;
          setRequest(next);
          const msg = `${next.request_code}: ${t.helpTimeline[next.status]}`;
          notify('info', msg);
          if (profile?.notification_prefs?.push) {
            triggerBrowserPushNotification(t.liveHelp.trackingTitle, msg);
          }
          void loadTracker();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'responder_location_updates', filter: `help_request_id=eq.${id}` },
        (payload) => {
          const loc = payload.new as ResponderLocationUpdate;
          if (loc && loc.is_sharing) {
            setResponderLoc(loc);
          } else {
            setResponderLoc(null);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'status_history', filter: `entity_id=eq.${id}` },
        () => {
          void loadTracker();
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [id, loadTracker, notify, profile?.notification_prefs?.push, t]);

  if (loading) {
    return (
      <AppShell>
        <div className="h-64 rounded-2xl bg-white border border-[#E8EDF4] animate-pulse" />
      </AppShell>
    );
  }

  if (!request) {
    return (
      <AppShell>
        <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 text-center space-y-3">
          <p className="text-sm text-[#64748B]">{t.common.empty}</p>
          <Link to="/live-help" className="inline-flex items-center gap-2 text-sm font-bold text-[#2878F0]">
            <ArrowLeft className="w-4 h-4" /> {t.nav.liveHelp}
          </Link>
        </div>
      </AppShell>
    );
  }

  const incidentCenter: [number, number] =
    request.latitude && request.longitude
      ? [request.latitude, request.longitude]
      : JABALPUR_CENTER;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/live-help"
              className="rounded-xl border border-[#E8EDF4] bg-white p-2 text-[#182438] hover:border-[#2878F0]"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="text-xs font-bold text-[#2878F0]">{request.request_code}</div>
              <h1 className="font-display text-2xl font-bold text-[#0B1730]">
                {t.liveHelp.trackingTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#20A779]/15 px-3 py-1 text-xs font-bold text-[#126B4D]">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Realtime</span>
            </span>
            <HelpStatusBadge status={request.status} />
          </div>
        </div>

        {/* Unassigned honest state */}
        {!request.assigned_responder_id && request.status !== 'resolved' && request.status !== 'cancelled' && (
          <div className="rounded-2xl border border-[#2878F0]/30 bg-[#2878F0]/10 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#2878F0] shrink-0 mt-0.5" />
            <p className="text-sm font-semibold text-[#123B69]">{t.liveHelp.notAssignedYet}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Zomato-style Progress Timeline + Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F4F7FB] rounded-xl p-3.5 border border-[#E8EDF4]">
                <div>
                  <span className="text-[#64748B] block">{t.liveHelp.submittedAt}</span>
                  <span className="font-bold text-[#182438]">
                    {new Date(request.created_at).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t.liveHelp.lastUpdated}</span>
                  <span className="font-bold text-[#182438]">
                    {new Date(request.updated_at).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t.liveHelp.assignedDept}</span>
                  <span className="font-bold text-[#182438]">
                    {request.assigned_department || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t.liveHelp.etaLabel}</span>
                  <span className="font-bold text-[#2878F0]">
                    {request.estimated_arrival_minutes !== null
                      ? `${request.estimated_arrival_minutes} min`
                      : t.liveHelp.etaUnavailable}
                  </span>
                </div>
              </div>

              {responder && (
                <div className="rounded-xl border border-[#20A779]/30 bg-[#20A779]/10 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-[#126B4D]">
                      {t.liveHelp.assignedResponder}
                    </div>
                    <div className="text-sm font-bold text-[#0B1730]">{responder.full_name}</div>
                    <div className="text-xs text-[#64748B]">
                      {responder.department} {responder.unit_code ? `• ${responder.unit_code}` : ''}
                    </div>
                  </div>
                  <ShieldCheck className="w-6 h-6 text-[#20A779] shrink-0" />
                </div>
              )}

              <HelpTrackingTimeline currentStatus={request.status} history={history} />
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-[#182438]">
                  {t.liveHelp.contactSupport}
                </h2>
                <Link
                  to="/emergency"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5484D] hover:bg-[#9E1C20] px-3.5 py-2 text-xs font-bold text-white transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{t.emergency.callNow}</span>
                </Link>
              </div>
              <div className="text-xs text-[#64748B] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F08A35] shrink-0 mt-0.5" />
                <span>{t.liveHelp.safetyBanner}</span>
              </div>
            </div>
          </div>

          {/* Right: Live Map & Responder GPS */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#182438]">
                  {t.liveHelp.responderLiveMap}
                </h2>
                {responderLoc ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126B4D]">
                    <Clock className="w-3.5 h-3.5" />
                    {t.liveHelp.lastLocationUpdate}:{' '}
                    {new Date(responderLoc.updated_at).toLocaleTimeString()}
                  </span>
                ) : (
                  <span className="text-xs text-[#64748B]">{t.liveHelp.gpsNotSharing}</span>
                )}
              </div>

              <WaterloggingMap
                center={incidentCenter}
                zoom={14}
                heightClass="h-[380px]"
                enableClustering={false}
                selectedPin={
                  request.latitude && request.longitude
                    ? {
                        lat: request.latitude,
                        lng: request.longitude,
                        label: `${request.locality} (${request.request_code})`,
                      }
                    : null
                }
                responderPin={
                  responderLoc && responderLoc.is_sharing
                    ? {
                        lat: responderLoc.latitude,
                        lng: responderLoc.longitude,
                        updatedAt: responderLoc.updated_at,
                      }
                    : null
                }
              />

              <div className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3.5 text-xs space-y-1">
                <div className="font-bold text-[#182438]">
                  {t.helpCategories[request.category]} — {request.locality}
                </div>
                <p className="text-[#64748B]">{request.description}</p>
                {request.landmark && (
                  <p className="text-[#64748B]">
                    {t.reportForm.landmark}: {request.landmark}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
