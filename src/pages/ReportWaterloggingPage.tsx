import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Camera, CheckCircle2, Droplets, MapPin } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { LocationSelector, type LocationSelectionValue } from '../components/LocationSelector';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { SeverityBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import {
  findNearbyDuplicateReports,
  formatPublicReporterName,
  type DuplicateCandidate,
} from '../lib/geo';
import { requireSupabase, supabase } from '../lib/supabase';
import {
  normalizeIndianMobile,
  validateImageFile,
  validateIndianMobile,
} from '../lib/validation';
import type { SeverityLevel, WaterloggingReport } from '../types/database';

export const ReportWaterloggingPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [reporterName, setReporterName] = useState(profile?.full_name || '');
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
  const [streetRoad, setStreetRoad] = useState('');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('moderate');
  const [reportedAt, setReportedAt] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [existingReports, setExistingReports] = useState<WaterloggingReport[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdReport, setCreatedReport] = useState<WaterloggingReport | null>(null);

  useEffect(() => {
    if (profile) {
      setReporterName((prev) => prev || profile.full_name);
      setMobile((prev) => prev || profile.mobile);
    }
  }, [profile]);

  useEffect(() => {
    if (!supabase) return;
    void supabase
      .from('waterlogging_reports')
      .select('*')
      .neq('status', 'resolved')
      .neq('status', 'rejected')
      .neq('status', 'duplicate')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (data) setExistingReports(data as WaterloggingReport[]);
      });
  }, []);

  useEffect(() => {
    if (locationVal.latitude && locationVal.longitude) {
      const found = findNearbyDuplicateReports(
        locationVal.latitude,
        locationVal.longitude,
        existingReports,
        200,
        48
      );
      setDuplicates(found);
    }
  }, [locationVal.latitude, locationVal.longitude, existingReports]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      notify(
        'error',
        check.reason === 'type' ? t.common.invalidImageType : t.common.invalidImageSize
      );
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleConfirmDuplicate = async (existing: WaterloggingReport) => {
    if (!user || !supabase) return;
    if (existing.user_id === user.id) {
      notify('error', t.map.ownReportCannotVerify);
      return;
    }
    try {
      const { error } = await supabase.from('report_verifications').insert({
        report_id: existing.id,
        user_id: user.id,
        is_still_accurate: true,
      });
      if (error && error.code !== '23505') throw error;
      notify('success', language === 'hi' ? 'मौजूदा रिपोर्ट की पुष्टि की गई।' : 'Existing report confirmed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!reporterName.trim() || !mobile.trim() || !locationVal.locality.trim() || !description.trim()) {
      notify('error', t.common.required);
      return;
    }
    if (!validateIndianMobile(mobile)) {
      notify('error', t.common.invalidMobile);
      return;
    }
    if (!locationVal.latitude || !locationVal.longitude) {
      notify(
        'error',
        language === 'hi'
          ? 'कृपया मानचित्र पर स्थान चुनें या GPS का उपयोग करें।'
          : 'Please pick a location on the map or detect GPS.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const client = requireSupabase();
      let photoUrl = '';

      if (photoFile) {
        const ext = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `${user.id}/rpt-${Date.now()}.${ext}`;
        const { error: uploadErr } = await client.storage
          .from('incident-photos')
          .upload(path, photoFile, { upsert: false });
        if (uploadErr) throw uploadErr;
        const { data: pub } = client.storage.from('incident-photos').getPublicUrl(path);
        photoUrl = pub.publicUrl;
      }

      const displayName = formatPublicReporterName(
        reporterName,
        Boolean(profile?.privacy_prefs?.hide_name_on_public_reports)
      );

      const { data: inserted, error: insertErr } = await client
        .from('waterlogging_reports')
        .insert({
          user_id: user.id,
          reporter_display_name: displayName,
          location_type: locationVal.locationType,
          ward_number: locationVal.wardNumber,
          village_name: locationVal.villageName,
          locality: locationVal.locality.trim(),
          street_road: streetRoad.trim(),
          landmark: landmark.trim(),
          latitude: locationVal.latitude,
          longitude: locationVal.longitude,
          description: description.trim(),
          severity,
          photo_url: photoUrl,
          reported_at: new Date(reportedAt).toISOString(),
        })
        .select('*')
        .single();

      if (insertErr) throw insertErr;

      await client.from('report_private_details').insert({
        report_id: inserted.id,
        user_id: user.id,
        reporter_mobile: normalizeIndianMobile(mobile),
      });

      setCreatedReport(inserted as WaterloggingReport);
      notify('success', t.reportForm.successTitle);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdReport) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto rounded-3xl bg-white border border-[#E8EDF4] shadow-elevated p-8 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-full bg-[#20A779]/15 text-[#20A779] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1730]">{t.reportForm.successTitle}</h1>
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4">
            <div className="text-xs font-semibold text-[#64748B]">{t.reportForm.successCode}</div>
            <div className="font-display text-xl font-bold text-[#2878F0] mt-1">
              {createdReport.report_code}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/map"
              className="rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-5 py-2.5 text-sm font-bold text-white transition"
            >
              {t.reportForm.viewOnMap}
            </Link>
            <Link
              to="/track-reports"
              className="rounded-xl border border-[#E8EDF4] bg-white hover:border-[#2878F0] px-5 py-2.5 text-sm font-bold text-[#182438] transition"
            >
              {t.reportForm.trackReport}
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
            {t.reportForm.title}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">{t.reportForm.subtitle}</p>
        </div>

        {duplicates.length > 0 && (
          <div className="rounded-2xl border border-[#E7B93E] bg-[#E7B93E]/10 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#F08A35] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-sm font-bold text-[#7A5B00]">
                  {t.reportForm.duplicateAlertTitle} ({duplicates.length})
                </h2>
                <p className="text-xs text-[#7A5B00] mt-0.5">{t.reportForm.duplicateAlertDesc}</p>
              </div>
            </div>
            <div className="space-y-2">
              {duplicates.slice(0, 2).map((dup) => (
                <div
                  key={dup.report.id}
                  className="rounded-xl bg-white border border-[#E8EDF4] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#182438]">{dup.report.locality}</span>
                      <SeverityBadge severity={dup.report.severity} />
                      <span className="text-[11px] text-[#64748B]">~{dup.distanceMeters}m</span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">{dup.report.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleConfirmDuplicate(dup.report)}
                    className="rounded-xl bg-[#2878F0] px-3 py-1.5 text-xs font-bold text-white shrink-0"
                  >
                    {t.reportForm.confirmExisting}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E8EDF4] p-5 sm:p-6 shadow-card space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.reporterName} *
                </label>
                <input
                  type="text"
                  required
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.mobile} *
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

            <div className="rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4">
              <LocationSelector
                value={locationVal}
                onChange={setLocationVal}
                showGpsButton
                compact
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.streetRoad}
                </label>
                <input
                  type="text"
                  value={streetRoad}
                  onChange={(e) => setStreetRoad(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>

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
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-2">
                {t.reportForm.severityLabel} *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {(['minor', 'moderate', 'heavy', 'critical'] as SeverityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSeverity(lvl)}
                    className={`rounded-xl border p-3 text-left transition ${
                      severity === lvl
                        ? 'border-[#2878F0] bg-[#2878F0]/10 shadow-sm'
                        : 'border-[#E8EDF4] bg-white hover:border-[#2878F0]/40'
                    }`}
                  >
                    <SeverityBadge severity={lvl} />
                  </button>
                ))}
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
                placeholder={t.reportForm.descriptionPlaceholder}
                className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.dateTime}
                </label>
                <input
                  type="datetime-local"
                  value={reportedAt}
                  onChange={(e) => setReportedAt(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.reportForm.photoLabel}
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F7FB] hover:border-[#2878F0] px-3 py-2.5 text-xs font-semibold text-[#182438] cursor-pointer">
                  <Camera className="w-4 h-4 text-[#2878F0]" />
                  <span className="truncate">{photoFile ? photoFile.name : 'Choose Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {photoPreview && (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="mt-2 h-24 w-full object-cover rounded-xl border border-[#E8EDF4]"
                  />
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] py-3 px-5 text-sm font-bold text-white transition shadow-sm disabled:opacity-50"
            >
              <Droplets className="w-4 h-4" />
              <span>{submitting ? t.common.loading : t.reportForm.submitReport}</span>
            </button>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-4 shadow-card space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#182438]">
                  <MapPin className="w-4 h-4 text-[#2878F0]" />
                  {t.map.tapMapToSelect}
                </span>
                {locationVal.latitude && locationVal.longitude && (
                  <span className="text-[#64748B] font-mono text-[11px]">
                    {locationVal.latitude.toFixed(4)}, {locationVal.longitude.toFixed(4)}
                  </span>
                )}
              </div>

              <WaterloggingMap
                reports={existingReports.slice(0, 60)}
                center={
                  locationVal.latitude && locationVal.longitude
                    ? [locationVal.latitude, locationVal.longitude]
                    : JABALPUR_CENTER
                }
                zoom={13}
                heightClass="h-[360px]"
                enableClustering={false}
                selectedPin={
                  locationVal.latitude && locationVal.longitude
                    ? { lat: locationVal.latitude, lng: locationVal.longitude, label: locationVal.locality || 'Selected Spot' }
                    : null
                }
                onPickLocation={(lat, lng) =>
                  setLocationVal((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
              />
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
};
