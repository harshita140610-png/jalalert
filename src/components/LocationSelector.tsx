import React, { useEffect, useMemo, useState } from 'react';
import { Crosshair, MapPin, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_DISTRICT_BLOCKS } from '../data/jabalpurDirectory';
import {
  fetchLocalitiesDirectory,
  fetchVillagesDirectory,
  fetchWardsDirectory,
} from '../lib/directoryService';
import { getCurrentBrowserPosition } from '../lib/geo';
import type { Locality, LocationType, Village, Ward } from '../types/database';

export interface LocationSelectionValue {
  locationType: LocationType;
  wardNumber: number | null;
  villageName: string;
  gramPanchayat: string;
  blockName: string;
  locality: string;
  pinCode: string;
  latitude?: number | null;
  longitude?: number | null;
}

interface LocationSelectorProps {
  value: LocationSelectionValue;
  onChange: (next: LocationSelectionValue) => void;
  showGpsButton?: boolean;
  onGpsDetected?: (coords: { latitude: number; longitude: number; accuracy: number }) => void;
  compact?: boolean;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  value,
  onChange,
  showGpsButton = false,
  onGpsDetected,
  compact = false,
}) => {
  const { language, t } = useLanguage();
  const [wards, setWards] = useState<Ward[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [localities, setLocalities] = useState<Locality[]>([]);
  const [wardQuery, setWardQuery] = useState('');
  const [localityFocused, setLocalityFocused] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    void fetchWardsDirectory().then(setWards);
    void fetchVillagesDirectory().then(setVillages);
    void fetchLocalitiesDirectory().then(setLocalities);
  }, []);

  const filteredWards = useMemo(() => {
    const q = wardQuery.trim().toLowerCase();
    if (!q) return wards;
    return wards.filter(
      (w) =>
        String(w.ward_number).includes(q) ||
        w.ward_name_en.toLowerCase().includes(q) ||
        w.ward_name_hi.toLowerCase().includes(q)
    );
  }, [wards, wardQuery]);

  const filteredVillages = useMemo(() => {
    if (!value.blockName) return villages;
    const matches = villages.filter((v) => v.block_name === value.blockName);
    return matches.length > 0 ? matches : villages;
  }, [villages, value.blockName]);

  const localitySuggestions = useMemo(() => {
    const q = value.locality.trim().toLowerCase();
    return localities
      .filter((l) => {
        if (!q) return true;
        return l.name_en.toLowerCase().includes(q) || l.name_hi.toLowerCase().includes(q);
      })
      .slice(0, 8);
  }, [localities, value.locality]);

  const handleSelectLocality = (loc: Locality) => {
    onChange({
      ...value,
      locality: loc.name_en,
      pinCode: value.pinCode || loc.pin_code,
      blockName: loc.block_name || value.blockName,
      latitude: loc.latitude,
      longitude: loc.longitude,
    });
    setLocalityFocused(false);
  };

  const handleSelectVillage = (villageName: string) => {
    const found = villages.find((v) => v.village_name_en === villageName);
    onChange({
      ...value,
      villageName,
      gramPanchayat: found?.gram_panchayat || value.gramPanchayat,
      blockName: found?.block_name || value.blockName,
      pinCode: found?.pin_code || value.pinCode,
      locality: value.locality || villageName,
      latitude: found?.latitude ?? value.latitude,
      longitude: found?.longitude ?? value.longitude,
    });
  };

  const handleDetectGps = async () => {
    setGpsLoading(true);
    setGpsError('');
    try {
      const pos = await getCurrentBrowserPosition();
      onChange({
        ...value,
        latitude: pos.latitude,
        longitude: pos.longitude,
      });
      onGpsDetected?.(pos);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'Unable to detect GPS location');
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Urban / Rural Switch */}
      <div>
        <label className="block text-xs font-semibold text-[#182438] mb-1.5">{t.auth.areaType}</label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                locationType: 'urban',
                villageName: '',
                gramPanchayat: '',
              })
            }
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
              value.locationType === 'urban'
                ? 'border-[#2878F0] bg-[#2878F0]/10 text-[#123B69]'
                : 'border-[#E8EDF4] bg-white text-[#64748B] hover:border-[#2878F0]/40'
            }`}
          >
            {t.auth.urban}
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                locationType: 'rural',
                wardNumber: null,
              })
            }
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
              value.locationType === 'rural'
                ? 'border-[#2878F0] bg-[#2878F0]/10 text-[#123B69]'
                : 'border-[#E8EDF4] bg-white text-[#64748B] hover:border-[#2878F0]/40'
            }`}
          >
            {t.auth.rural}
          </button>
        </div>
      </div>

      {value.locationType === 'urban' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.wardNumber}
            </label>
            <div className="relative mb-1.5">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
              <input
                type="text"
                value={wardQuery}
                onChange={(e) => setWardQuery(e.target.value)}
                placeholder={language === 'hi' ? 'वार्ड संख्या खोजें...' : 'Filter ward 1–79...'}
                className="w-full rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] pl-8 pr-3 py-1.5 text-xs focus:border-[#2878F0] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={value.wardNumber ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  wardNumber: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
            >
              <option value="">{language === 'hi' ? 'वार्ड चुनें' : 'Select JMC Ward'}</option>
              {filteredWards.map((w) => (
                <option key={w.ward_number} value={w.ward_number}>
                  {language === 'hi'
                    ? `वार्ड ${w.ward_number} — ${w.ward_name_hi || w.ward_name_en}`
                    : `Ward ${w.ward_number} — ${w.ward_name_en}`}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.locality} *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
              <input
                type="text"
                value={value.locality}
                onFocus={() => setLocalityFocused(true)}
                onBlur={() => setTimeout(() => setLocalityFocused(false), 180)}
                onChange={(e) => onChange({ ...value, locality: e.target.value })}
                placeholder={language === 'hi' ? 'जैसे: राइट टाउन, विजय नगर' : 'e.g. Wright Town, Vijay Nagar'}
                className="w-full rounded-xl border border-[#E8EDF4] bg-white pl-9 pr-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
              />
            </div>
            {localityFocused && localitySuggestions.length > 0 && (
              <div className="absolute z-30 mt-1 w-full rounded-xl border border-[#E8EDF4] bg-white shadow-elevated max-h-48 overflow-y-auto">
                {localitySuggestions.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onMouseDown={() => handleSelectLocality(loc)}
                    className="w-full text-left px-3 py-2 text-xs hover:bg-[#F4F7FB] flex items-center justify-between"
                  >
                    <span className="font-semibold text-[#182438]">
                      {language === 'hi' && loc.name_hi ? `${loc.name_hi} (${loc.name_en})` : loc.name_en}
                    </span>
                    <span className="text-[#64748B]">{loc.pin_code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.blockName} *
            </label>
            <select
              value={value.blockName}
              onChange={(e) => onChange({ ...value, blockName: e.target.value })}
              className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
            >
              <option value="">{language === 'hi' ? 'विकासखंड चुनें' : 'Select Block'}</option>
              {JABALPUR_DISTRICT_BLOCKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.villageName} *
            </label>
            <input
              type="text"
              list="jabalpur-villages-list"
              value={value.villageName}
              onChange={(e) => handleSelectVillage(e.target.value)}
              placeholder={language === 'hi' ? 'ग्राम चुनें या लिखें' : 'Select or enter village'}
              className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
            />
            <datalist id="jabalpur-villages-list">
              {filteredVillages.map((v) => (
                <option key={v.id} value={v.village_name_en}>
                  {v.village_name_hi ? `${v.village_name_hi} (${v.block_name})` : v.block_name}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.gramPanchayat}
            </label>
            <input
              type="text"
              value={value.gramPanchayat}
              onChange={(e) => onChange({ ...value, gramPanchayat: e.target.value })}
              placeholder={language === 'hi' ? 'ग्राम पंचायत' : 'Gram Panchayat name'}
              className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#182438] mb-1">
              {t.auth.locality} *
            </label>
            <input
              type="text"
              value={value.locality}
              onChange={(e) => onChange({ ...value, locality: e.target.value })}
              placeholder={language === 'hi' ? 'मोहल्ला / क्षेत्र' : 'Hamlet / Locality'}
              className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-[#182438] mb-1">
            {t.auth.pinCode}
          </label>
          <input
            type="text"
            maxLength={6}
            value={value.pinCode}
            onChange={(e) => onChange({ ...value, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            placeholder="482001"
            className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm text-[#182438] focus:border-[#2878F0] focus:outline-none"
          />
        </div>

        {showGpsButton && (
          <div>
            <button
              type="button"
              onClick={() => void handleDetectGps()}
              disabled={gpsLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#2878F0]/40 bg-[#F4F7FB] hover:bg-[#2878F0]/10 px-4 py-2.5 text-sm font-semibold text-[#123B69] transition disabled:opacity-60"
            >
              <Crosshair className={`w-4 h-4 text-[#2878F0] ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsLoading ? t.common.loading : t.reportForm.detectGps}</span>
            </button>
          </div>
        )}
      </div>

      {gpsError && <p className="text-xs text-[#E5484D]">{gpsError}</p>}
    </div>
  );
};
