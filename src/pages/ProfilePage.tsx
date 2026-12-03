import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, Camera, Lock, LogOut, MapPin, Shield, Trash2, User as UserIcon } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { LocationSelector, type LocationSelectionValue } from '../components/LocationSelector';
import { HelpStatusBadge, ReportStatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { requestBrowserNotificationPermission } from '../lib/notifications';
import { requireSupabase, supabase } from '../lib/supabase';
import { normalizeIndianMobile, validateImageFile, validateIndianMobile } from '../lib/validation';
import type {
  HelpRequest,
  Language,
  NotificationPrefs,
  PrivacyPrefs,
  UserSavedLocation,
  WaterloggingReport,
} from '../types/database';

export const ProfilePage: React.FC = () => {
  const { user, profile, refreshProfile, updatePassword, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [locationVal, setLocationVal] = useState<LocationSelectionValue>({
    locationType: 'urban',
    wardNumber: null,
    villageName: '',
    gramPanchayat: '',
    blockName: 'Jabalpur',
    locality: '',
    pinCode: '',
  });
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    in_app: true,
    push: false,
    status_updates: true,
    waterlogging_alerts: true,
    rainfall_warnings: true,
    road_closures: true,
    resolved_updates: true,
  });
  const [privacyPrefs, setPrivacyPrefs] = useState<PrivacyPrefs>({
    hide_name_on_public_reports: false,
    allow_gps_autofill: true,
  });

  const [savedLocations, setSavedLocations] = useState<UserSavedLocation[]>([]);
  const [myReports, setMyReports] = useState<WaterloggingReport[]>([]);
  const [myHelp, setMyHelp] = useState<HelpRequest[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const initialTab = searchParams.get('tab') === 'settings' ? 'settings' : 'profile';
  const [activeTab, setActiveTab] = useState<'profile' | 'settings' | 'activity'>(initialTab);

  useEffect(() => {
    if (searchParams.get('tab') === 'settings') {
      setActiveTab('settings');
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setMobile(profile.mobile || '');
      setAddress(profile.residential_address || '');
      setLocationVal({
        locationType: profile.location_type || 'urban',
        wardNumber: profile.ward_number ?? null,
        villageName: profile.village_name || '',
        gramPanchayat: profile.gram_panchayat || '',
        blockName: profile.block_name || 'Jabalpur',
        locality: profile.locality || '',
        pinCode: profile.pin_code || '',
      });
      if (profile.notification_prefs) setNotifPrefs(profile.notification_prefs);
      if (profile.privacy_prefs) setPrivacyPrefs(profile.privacy_prefs);
    }
  }, [profile]);

  useEffect(() => {
    if (!supabase || !user) return;
    void Promise.all([
      supabase.from('user_saved_locations').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('waterlogging_reports').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('help_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
    ]).then(([locsRes, rptsRes, helpRes]) => {
      setSavedLocations((locsRes.data as UserSavedLocation[]) ?? []);
      setMyReports((rptsRes.data as WaterloggingReport[]) ?? []);
      setMyHelp((helpRes.data as HelpRequest[]) ?? []);
    });
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (mobile.trim() && !validateIndianMobile(mobile)) {
      notify('error', t.common.invalidMobile);
      return;
    }
    setSaving(true);
    try {
      const client = requireSupabase();
      const { error } = await client
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          mobile: mobile.trim() ? normalizeIndianMobile(mobile) : '',
          residential_address: address.trim(),
          preferred_language: language,
          location_type: locationVal.locationType,
          ward_number: locationVal.wardNumber,
          village_name: locationVal.villageName,
          gram_panchayat: locationVal.gramPanchayat,
          block_name: locationVal.blockName,
          locality: locationVal.locality,
          pin_code: locationVal.pinCode,
          notification_prefs: notifPrefs,
          privacy_prefs: privacyPrefs,
        })
        .eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      notify('success', t.profile.savedSuccess);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      notify('error', check.reason === 'type' ? t.common.invalidImageType : t.common.invalidImageSize);
      return;
    }
    setUploadingAvatar(true);
    try {
      const client = requireSupabase();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await client.storage.from('avatars').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = client.storage.from('avatars').getPublicUrl(path);
      const { error: dbErr } = await client
        .from('profiles')
        .update({ avatar_url: pub.publicUrl })
        .eq('id', user.id);
      if (dbErr) throw dbErr;
      await refreshProfile();
      notify('success', t.profile.savedSuccess);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleTogglePush = async (checked: boolean) => {
    if (checked) {
      const perm = await requestBrowserNotificationPermission();
      if (perm !== 'granted') {
        notify(
          'info',
          language === 'hi'
            ? 'ब्राउज़र पुश सूचना अनुमति नहीं मिली।'
            : 'Browser push notification permission was not granted.'
        );
        return;
      }
    }
    setNotifPrefs((prev) => ({ ...prev, push: checked }));
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notify('error', t.common.passwordMin);
      return;
    }
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      notify('success', language === 'hi' ? 'पासवर्ड अपडेट हो गया।' : 'Password updated successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleDeleteSavedLocation = async (id: string) => {
    if (!supabase) return;
    await supabase.from('user_saved_locations').delete().eq('id', id);
    setSavedLocations((prev) => prev.filter((l) => l.id !== id));
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
              {t.profile.title}
            </h1>
            <p className="text-sm text-[#64748B] mt-1">{t.profile.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5484D]/40 bg-white hover:bg-[#E5484D]/10 px-4 py-2 text-xs font-bold text-[#9E1C20] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.nav.logout}</span>
          </button>
        </div>

        {/* Profile Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'profile', label: t.nav.profile, icon: UserIcon },
            { id: 'settings', label: t.nav.settings, icon: Bell },
            { id: 'activity', label: `${t.profile.myReports} & ${t.profile.myHelpRequests}`, icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as 'profile' | 'settings' | 'activity')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-[#0B1730] text-white'
                    : 'bg-white border border-[#E8EDF4] text-[#182438] hover:border-[#2878F0]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'profile' && (
          <form onSubmit={(e) => void handleSaveProfile(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-4 text-center">
              <div className="relative mx-auto h-24 w-24 rounded-full bg-[#0B1730] text-white flex items-center justify-center overflow-hidden border-4 border-[#F4F7FB] shadow-sm">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="w-10 h-10 text-[#35C6D9]" />
                )}
              </div>
              <div>
                <div className="font-display font-bold text-lg text-[#182438]">{profile?.full_name || 'Resident'}</div>
                <div className="text-xs text-[#64748B]">{profile?.email || user?.email}</div>
                <span className="mt-2 inline-block rounded-full bg-[#2878F0]/10 px-3 py-0.5 text-[11px] font-bold uppercase text-[#123B69]">
                  {profile?.role || 'user'}
                </span>
              </div>

              <label className="inline-flex items-center gap-2 rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] hover:border-[#2878F0] px-4 py-2 text-xs font-bold text-[#182438] cursor-pointer">
                <Camera className="w-4 h-4 text-[#2878F0]" />
                <span>{uploadingAvatar ? t.common.loading : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {t.auth.fullName}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {t.auth.mobile}
                  </label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {t.auth.preferredLang}
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language, user?.id)}
                    className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {language === 'hi' ? 'आवासीय पता' : 'Residential Address'}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4">
                <LocationSelector value={locationVal} onChange={setLocationVal} compact />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-6 py-3 text-sm font-bold text-white transition disabled:opacity-50"
              >
                {saving ? t.common.loading : t.profile.saveChanges}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={(e) => void handleSaveProfile(e)} className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-5">
              <h2 className="font-display text-lg font-bold text-[#182438] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#2878F0]" />
                <span>{t.profile.notifSettings}</span>
              </h2>
              <div className="space-y-3 text-sm">
                <label className="flex items-center justify-between rounded-xl bg-[#F4F7FB] p-3">
                  <span>{t.profile.enablePush}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs.push}
                    onChange={(e) => void handleTogglePush(e.target.checked)}
                    className="rounded text-[#2878F0]"
                  />
                </label>
                {(
                  [
                    ['in_app', language === 'hi' ? 'इन-ऐप सूचनाएँ' : 'In-App Notifications'],
                    ['status_updates', language === 'hi' ? 'सहायता व रिपोर्ट स्थिति अपडेट' : 'Help & Report Status Updates'],
                    ['waterlogging_alerts', language === 'hi' ? 'जलभराव अलर्ट' : 'Locality Waterlogging Alerts'],
                    ['rainfall_warnings', language === 'hi' ? 'भारी वर्षा चेतावनी' : 'Heavy Rainfall Warnings'],
                    ['road_closures', language === 'hi' ? 'सड़क बंद सूचना' : 'Road Closure Notifications'],
                    ['resolved_updates', language === 'hi' ? 'समाधान अपडेट' : 'Resolved Report Updates'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between rounded-xl border border-[#E8EDF4] p-3">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs[key]}
                      onChange={(e) => setNotifPrefs((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="rounded text-[#2878F0]"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E8EDF4] space-y-3">
                <h3 className="font-display text-base font-bold text-[#182438] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#2878F0]" />
                  <span>{t.profile.privacySettings}</span>
                </h3>
                <label className="flex items-start gap-2.5 text-xs text-[#182438] rounded-xl border border-[#E8EDF4] p-3">
                  <input
                    type="checkbox"
                    checked={privacyPrefs.hide_name_on_public_reports}
                    onChange={(e) =>
                      setPrivacyPrefs((prev) => ({
                        ...prev,
                        hide_name_on_public_reports: e.target.checked,
                      }))
                    }
                    className="mt-0.5 rounded text-[#2878F0]"
                  />
                  <span>{t.profile.hideName}</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-5 py-2.5 text-sm font-bold text-white transition"
              >
                {saving ? t.common.loading : t.profile.saveChanges}
              </button>
            </form>

            <div className="space-y-6">
              <form onSubmit={(e) => void handlePasswordUpdate(e)} className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-4">
                <h2 className="font-display text-lg font-bold text-[#182438] flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#2878F0]" />
                  <span>{t.profile.changePassword}</span>
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {t.profile.newPassword}
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B1730] hover:bg-[#123B69] px-5 py-2.5 text-sm font-bold text-white transition"
                >
                  {t.profile.updatePasswordBtn}
                </button>
              </form>

              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#182438]">
                    {t.neighbourhood.savedLocations}
                  </h2>
                  <Link to="/neighbourhood" className="text-xs font-bold text-[#2878F0] hover:underline">
                    {t.neighbourhood.addLocation} →
                  </Link>
                </div>
                {savedLocations.length === 0 ? (
                  <p className="text-xs text-[#64748B]">{t.neighbourhood.noSavedLocations}</p>
                ) : (
                  <div className="space-y-2">
                    {savedLocations.map((loc) => (
                      <div key={loc.id} className="rounded-xl border border-[#E8EDF4] p-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#182438]">{loc.label}</div>
                          <div className="text-[#64748B]">{loc.locality}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSavedLocation(loc.id)}
                          className="text-[#E5484D] hover:opacity-75"
                          aria-label="Delete saved location"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">{t.profile.myReports}</h2>
              {myReports.length === 0 ? (
                <p className="text-xs text-[#64748B]">{t.common.empty}</p>
              ) : (
                myReports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#2878F0]">{r.report_code}</div>
                      <div className="font-semibold text-[#182438]">{r.locality}</div>
                    </div>
                    <ReportStatusBadge status={r.status} />
                  </div>
                ))
              )}
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">{t.profile.myHelpRequests}</h2>
              {myHelp.length === 0 ? (
                <p className="text-xs text-[#64748B]">{t.common.empty}</p>
              ) : (
                myHelp.map((h) => (
                  <Link
                    key={h.id}
                    to={`/live-help/${h.id}`}
                    className="block rounded-xl border border-[#E8EDF4] hover:border-[#2878F0] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#2878F0]">{h.request_code}</span>
                      <HelpStatusBadge status={h.status} />
                    </div>
                    <div className="font-semibold text-[#182438] mt-1">{h.locality}</div>
                  </Link>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
