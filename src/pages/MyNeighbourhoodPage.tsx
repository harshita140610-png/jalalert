import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, Compass, MapPin, Plus, Star, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { LocationSelector, type LocationSelectionValue } from '../components/LocationSelector';
import { ReportStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { WeatherCard } from '../components/WeatherCard';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import { requireSupabase, supabase } from '../lib/supabase';
import type { AppNotification, UserSavedLocation, WaterloggingReport } from '../types/database';

export const MyNeighbourhoodPage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [savedLocations, setSavedLocations] = useState<UserSavedLocation[]>([]);
  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [announcements, setAnnouncements] = useState<AppNotification[]>([]);
  const [activeLocId, setActiveLocId] = useState<string>('primary');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newLabel, setNewLabel] = useState('');
  const [newLocVal, setNewLocVal] = useState<LocationSelectionValue>({
    locationType: 'urban',
    wardNumber: null,
    villageName: '',
    gramPanchayat: '',
    blockName: 'Jabalpur',
    locality: '',
    pinCode: '',
  });
  const [savingLoc, setSavingLoc] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    const [locsRes, rptsRes, notifRes] = await Promise.all([
      supabase
        .from('user_saved_locations')
        .select('*')
        .eq('user_id', user.id)
        .order('is_primary', { ascending: false }),
      supabase
        .from('waterlogging_reports')
        .select('*')
        .neq('status', 'rejected')
        .neq('status', 'duplicate')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(15),
    ]);
    setSavedLocations((locsRes.data as UserSavedLocation[]) ?? []);
    setReports((rptsRes.data as WaterloggingReport[]) ?? []);
    setAnnouncements((notifRes.data as AppNotification[]) ?? []);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeFocus = useMemo(() => {
    if (activeLocId !== 'primary') {
      const found = savedLocations.find((s) => s.id === activeLocId);
      if (found) {
        return {
          locality: found.locality,
          wardNumber: found.ward_number,
          villageName: found.village_name,
          lat: found.latitude ?? JABALPUR_CENTER[0],
          lng: found.longitude ?? JABALPUR_CENTER[1],
        };
      }
    }
    return {
      locality: profile?.locality || '',
      wardNumber: profile?.ward_number ?? null,
      villageName: profile?.village_name || '',
      lat: JABALPUR_CENTER[0],
      lng: JABALPUR_CENTER[1],
    };
  }, [activeLocId, savedLocations, profile]);

  const nearbyReports = useMemo(() => {
    return reports.filter((r) => {
      if (activeFocus.wardNumber && r.ward_number === activeFocus.wardNumber) return true;
      if (
        activeFocus.villageName &&
        r.village_name.toLowerCase() === activeFocus.villageName.toLowerCase()
      ) {
        return true;
      }
      if (
        activeFocus.locality &&
        r.locality.toLowerCase() === activeFocus.locality.toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [reports, activeFocus]);

  const criticalReports = nearbyReports.filter(
    (r) => r.status !== 'resolved' && (r.severity === 'critical' || r.severity === 'heavy')
  );
  const resolvedReports = nearbyReports.filter((r) => r.status === 'resolved');

  const handleToggleSubscription = async () => {
    if (!user || !profile) return;
    try {
      const client = requireSupabase();
      const nextVal = !profile.notification_prefs?.waterlogging_alerts;
      await client
        .from('profiles')
        .update({
          notification_prefs: {
            ...profile.notification_prefs,
            waterlogging_alerts: nextVal,
          },
        })
        .eq('id', user.id);
      await refreshProfile();
      notify('success', t.profile.savedSuccess);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newLabel.trim() || !newLocVal.locality.trim()) {
      notify('error', t.common.required);
      return;
    }
    setSavingLoc(true);
    try {
      const client = requireSupabase();
      const { error } = await client.from('user_saved_locations').insert({
        user_id: user.id,
        label: newLabel.trim(),
        location_type: newLocVal.locationType,
        ward_number: newLocVal.wardNumber,
        village_name: newLocVal.villageName,
        gram_panchayat: newLocVal.gramPanchayat,
        block_name: newLocVal.blockName,
        locality: newLocVal.locality.trim(),
        pin_code: newLocVal.pinCode,
        latitude: newLocVal.latitude ?? null,
        longitude: newLocVal.longitude ?? null,
        alerts_enabled: true,
      });
      if (error) throw error;
      setNewLabel('');
      setShowAddForm(false);
      await loadData();
      notify('success', t.profile.savedSuccess);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSavingLoc(false);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!supabase) return;
    await supabase.from('user_saved_locations').delete().eq('id', id);
    if (activeLocId === id) setActiveLocId('primary');
    await loadData();
  };

  const handleMakePrimaryProfileLoc = async (loc: UserSavedLocation) => {
    if (!user || !supabase) return;
    await supabase
      .from('profiles')
      .update({
        location_type: loc.location_type,
        ward_number: loc.ward_number,
        village_name: loc.village_name,
        gram_panchayat: loc.gram_panchayat,
        block_name: loc.block_name,
        locality: loc.locality,
        pin_code: loc.pin_code,
      })
      .eq('id', user.id);
    await refreshProfile();
    setActiveLocId('primary');
    notify('success', t.profile.savedSuccess);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
              {t.neighbourhood.title}
            </h1>
            <p className="text-sm text-[#64748B] mt-1">{t.neighbourhood.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleSubscription()}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
              profile?.notification_prefs?.waterlogging_alerts
                ? 'bg-[#20A779]/15 border-[#20A779]/40 text-[#126B4D]'
                : 'bg-white border-[#E8EDF4] text-[#64748B]'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>{t.neighbourhood.subscribeAlerts}</span>
          </button>
        </div>

        {/* Saved Locations Switcher */}
        <div className="rounded-2xl bg-white border border-[#E8EDF4] p-4 shadow-card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#182438] uppercase tracking-wider">
              {t.neighbourhood.savedLocations}
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2878F0] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.neighbourhood.addLocation}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveLocId('primary')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                activeLocId === 'primary'
                  ? 'border-[#2878F0] bg-[#2878F0] text-white'
                  : 'border-[#E8EDF4] bg-[#F4F7FB] text-[#182438]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>
                {profile?.locality || 'Primary'}{' '}
                {profile?.ward_number ? `(W-${profile.ward_number})` : ''}
              </span>
            </button>

            {savedLocations.map((loc) => (
              <div
                key={loc.id}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  activeLocId === loc.id
                    ? 'border-[#2878F0] bg-[#2878F0]/10 text-[#123B69]'
                    : 'border-[#E8EDF4] bg-white text-[#182438]'
                }`}
              >
                <button type="button" onClick={() => setActiveLocId(loc.id)}>
                  {loc.label}: {loc.locality}
                </button>
                <button
                  type="button"
                  onClick={() => void handleMakePrimaryProfileLoc(loc)}
                  title={t.neighbourhood.changeLocality}
                  className="text-[#E7B93E] hover:scale-110 transition"
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSaved(loc.id)}
                  className="text-[#E5484D] hover:opacity-75"
                  aria-label="Remove location"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {showAddForm && (
            <form
              onSubmit={(e) => void handleAddLocation(e)}
              className="mt-3 rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {language === 'hi' ? 'स्थान नाम (जैसे: घर, कार्यालय)' : 'Location Label (e.g. Home, Office)'} *
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2 text-sm"
                />
              </div>
              <LocationSelector value={newLocVal} onChange={setNewLocVal} compact />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-[#E8EDF4] bg-white px-4 py-2 text-xs font-semibold"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingLoc}
                  className="rounded-xl bg-[#2878F0] px-4 py-2 text-xs font-bold text-white"
                >
                  {savingLoc ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <WaterloggingMap
              reports={nearbyReports}
              center={[activeFocus.lat, activeFocus.lng]}
              zoom={13}
              heightClass="h-[340px]"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
                <h2 className="font-display text-base font-bold text-[#182438]">
                  {t.neighbourhood.activeBlockages} ({criticalReports.length})
                </h2>
                {criticalReports.length === 0 ? (
                  <p className="text-xs text-[#64748B]">{t.common.empty}</p>
                ) : (
                  criticalReports.map((r) => (
                    <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#182438]">{r.locality}</span>
                        <SeverityBadge severity={r.severity} />
                      </div>
                      <p className="text-xs text-[#64748B]">{r.description}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
                <h2 className="font-display text-base font-bold text-[#182438]">
                  {t.neighbourhood.resolvedRecent} ({resolvedReports.length})
                </h2>
                {resolvedReports.length === 0 ? (
                  <p className="text-xs text-[#64748B]">{t.common.empty}</p>
                ) : (
                  resolvedReports.map((r) => (
                    <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#182438]">{r.locality}</span>
                        <CheckCircle2 className="w-4 h-4 text-[#20A779]" />
                      </div>
                      <p className="text-xs text-[#64748B]">{r.description}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {t.neighbourhood.nearbyWaterlogging} ({nearbyReports.length})
              </h2>
              {nearbyReports.length === 0 ? (
                <EmptyState
                  icon={<MapPin className="w-6 h-6" />}
                  title={t.common.empty}
                  description={t.hero.noReportsYet}
                />
              ) : (
                <div className="space-y-2.5">
                  {nearbyReports.map((r) => (
                    <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#2878F0]">{r.report_code}</div>
                        <div className="text-sm font-bold text-[#182438]">{r.locality}</div>
                        <p className="text-xs text-[#64748B] mt-0.5">{r.description}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <SeverityBadge severity={r.severity} />
                        <ReportStatusBadge status={r.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <WeatherCard lat={activeFocus.lat} lon={activeFocus.lng} />

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {t.neighbourhood.announcements}
              </h2>
              {announcements.length === 0 ? (
                <p className="text-xs text-[#64748B]">{t.common.empty}</p>
              ) : (
                <div className="space-y-2.5">
                  {announcements.map((a) => (
                    <div key={a.id} className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3 text-xs">
                      <div className="font-bold text-[#182438]">
                        {language === 'hi' && a.title_hi ? a.title_hi : a.title_en}
                      </div>
                      <p className="text-[#64748B] mt-0.5">
                        {language === 'hi' && a.body_hi ? a.body_hi : a.body_en}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
