import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Camera, LifeBuoy, ArrowRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { LocationSelector, type LocationSelectionValue } from '../components/LocationSelector';
import { HelpStatusBadge } from '../components/StatusBadge';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import { requireSupabase, supabase } from '../lib/supabase';
import { normalizeIndianMobile, validateImageFile, validateIndianMobile } from '../lib/validation';
import type { HelpCategory, HelpRequest } from '../types/database';

const HELP_CATEGORIES: HelpCategory[] = [
  'severe_waterlogging',
  'road_blockage',
  'stranded_residents',
  'medical_assistance',
  'elderly_disabled_assistance',
  'rescue_assistance',
  'other_civic_emergency',
];

export const LiveHelpPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.full_name || '');
  const [mobile, setMobile] = useState(profile?.mobile || '');
  const [locationVal, setLocationVal] = useState<LocationSelectionValue>({
    locationType: profile?.location_type || 'urban',
    wardNumber: profile?.ward_number ?? null,
    villageName: profile?.village_name || '',
    gramPanchayat: profile?.gram_panchayat || '',
    blockName: profile?.block_name || 'Jabalpur',
    locality: profile?.locality || '',
    pinCode: profile?.pin_code || '',
    latitude: JABALPUR_CENTER[0],
    longitude: JABALPUR_CENTER[1],
  });
  const [landmark, setLandmark] = useState('');
  const [category, setCategory] = useState<HelpCategory>('severe_waterlogging');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [myRequests, setMyRequests] = useState<HelpRequest[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    if (profile) {
      setName((p) => p || profile.full_name);
      setMobile((p) => p || profile.mobile);
    }
  }, [profile]);

  useEffect(() => {
    if (!supabase || !user) {
      setLoadingList(false);
      return;
    }
    void supabase
      .from('help_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setMyRequests((data as HelpRequest[]) ?? []);
        setLoadingList(false);
      });
  }, [user]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      notify('error', check.reason === 'type' ? t.common.invalidImageType : t.common.invalidImageSize);
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim() || !mobile.trim() || !locationVal.locality.trim() || !description.trim()) {
      notify('error', t.common.required);
      return;
    }
    if (!validateIndianMobile(mobile)) {
      notify('error', t.common.invalidMobile);
      return;
    }

    setSubmitting(true);
    try {
      const client = requireSupabase();
      let photoUrl = '';

      if (photoFile) {
        const ext = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `${user.id}/hlp-${Date.now()}.${ext}`;
        const { error: upErr } = await client.storage.from('incident-photos').upload(path, photoFile);
        if (upErr) throw upErr;
        const { data: pub } = client.storage.from('incident-photos').getPublicUrl(path);
        photoUrl = pub.publicUrl;
      }

      const { data: inserted, error } = await client
        .from('help_requests')
        .insert({
          user_id: user.id,
          requester_name: name.trim(),
          requester_mobile: normalizeIndianMobile(mobile),
          location_type: locationVal.locationType,
          ward_number: locationVal.wardNumber,
          village_name: locationVal.villageName,
          locality: locationVal.locality.trim(),
          landmark: landmark.trim(),
          latitude: locationVal.latitude ?? null,
          longitude: locationVal.longitude ?? null,
          category,
          description: description.trim(),
          photo_url: photoUrl,
        })
        .select('*')
        .single();

      if (error) throw error;

      notify(
        'success',
        language === 'hi'
          ? 'सहायता अनुरोध दर्ज कर लिया गया है।'
          : 'Help request recorded. Opening Live Tracker...'
      );
      navigate(`/live-help/${inserted.id}`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
            {t.liveHelp.title}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">{t.liveHelp.subtitle}</p>
        </div>

        {/* Emergency Disclaimer */}
        <div className="rounded-2xl border-2 border-[#E5484D]/35 bg-[#E5484D]/10 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm font-semibold text-[#9E1C20] leading-relaxed">
            {t.liveHelp.safetyBanner}{' '}
            <Link to="/emergency" className="underline font-bold">
              {t.nav.emergencyContacts} →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="lg:col-span-7 rounded-2xl bg-white border border-[#E8EDF4] p-5 sm:p-6 shadow-card space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.mobile} *
                </label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-1.5">
                {t.liveHelp.categoryLabel} *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HelpCategory)}
                className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm font-medium text-[#182438] focus:border-[#2878F0] focus:outline-none"
              >
                {HELP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.helpCategories[c]}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4">
              <LocationSelector value={locationVal} onChange={setLocationVal} showGpsButton compact />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.landmark}
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.photoLabel}
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F7FB] px-3 py-2.5 text-xs font-semibold text-[#182438] cursor-pointer">
                  <Camera className="w-4 h-4 text-[#2878F0]" />
                  <span className="truncate">{photoFile ? photoFile.name : 'Optional Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-1">
                {t.reportForm.description} *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-[#64748B] mb-2">{t.map.tapMapToSelect}</div>
              <WaterloggingMap
                center={
                  locationVal.latitude && locationVal.longitude
                    ? [locationVal.latitude, locationVal.longitude]
                    : JABALPUR_CENTER
                }
                zoom={13}
                heightClass="h-[220px]"
                enableClustering={false}
                selectedPin={
                  locationVal.latitude && locationVal.longitude
                    ? { lat: locationVal.latitude, lng: locationVal.longitude }
                    : null
                }
                onPickLocation={(lat, lng) =>
                  setLocationVal((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] py-3 px-5 text-sm font-bold text-white transition shadow-sm disabled:opacity-50"
            >
              <LifeBuoy className="w-4 h-4" />
              <span>{submitting ? t.common.loading : t.liveHelp.submitBtn}</span>
            </button>
          </form>

          {/* My Help Requests List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
              <h2 className="font-display text-lg font-bold text-[#182438]">{t.liveHelp.myRequests}</h2>
              {loadingList ? (
                <div className="h-32 rounded-xl bg-[#F4F7FB] animate-pulse" />
              ) : myRequests.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">{t.liveHelp.noRequests}</p>
              ) : (
                <div className="space-y-3">
                  {myRequests.map((req) => (
                    <Link
                      key={req.id}
                      to={`/live-help/${req.id}`}
                      className="block rounded-2xl border border-[#E8EDF4] hover:border-[#2878F0] p-4 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2878F0]">{req.request_code}</span>
                        <HelpStatusBadge status={req.status} />
                      </div>
                      <div className="text-sm font-bold text-[#182438]">
                        {t.helpCategories[req.category]}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {req.locality} • {new Date(req.created_at).toLocaleString()}
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-[#2878F0] pt-1">
                        <span>{t.liveHelp.trackLive}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </Link>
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
