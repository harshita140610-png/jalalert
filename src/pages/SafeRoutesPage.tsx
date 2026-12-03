import React, { useEffect, useState } from 'react';
import { AlertTriangle, Crosshair, Navigation, Route as RouteIcon, Search } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AppShell } from '../components/AppShell';
import { WaterloggingMap, type RoutePolylineOverlay } from '../components/WaterloggingMap';
import { SeverityBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_CENTER, JABALPUR_EXAMPLE_LOCALITIES } from '../data/jabalpurDirectory';
import { getCurrentBrowserPosition } from '../lib/geo';
import {
  fetchRoutesWithWaterloggingCheck,
  searchJabalpurPlaces,
  type EvaluatedRoute,
  type GeocodedPlace,
} from '../lib/routing';
import { supabase } from '../lib/supabase';
import type { WaterloggingReport } from '../types/database';

export const SafeRoutesPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [startText, setStartText] = useState('Wright Town');
  const [endText, setEndText] = useState('Vijay Nagar');
  const [startCoords, setStartCoords] = useState<{ lat: number; lng: number }>({
    lat: 23.1645,
    lng: 79.9325,
  });
  const [endCoords, setEndCoords] = useState<{ lat: number; lng: number }>({
    lat: 23.1844,
    lng: 79.9145,
  });
  const [startResults, setStartResults] = useState<GeocodedPlace[]>([]);
  const [endResults, setEndResults] = useState<GeocodedPlace[]>([]);

  const [routes, setRoutes] = useState<EvaluatedRoute[]>([]);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState<number>(0);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [routeError, setRouteError] = useState('');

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
        setReports((data as WaterloggingReport[]) ?? []);
      });
  }, []);

  const resolvePlace = async (query: string, target: 'start' | 'end') => {
    const localMatch = JABALPUR_EXAMPLE_LOCALITIES.find(
      (l) => l.name_en.toLowerCase() === query.trim().toLowerCase()
    );
    if (localMatch) {
      if (target === 'start') {
        setStartCoords({ lat: localMatch.latitude, lng: localMatch.longitude });
        setStartResults([]);
      } else {
        setEndCoords({ lat: localMatch.latitude, lng: localMatch.longitude });
        setEndResults([]);
      }
      return;
    }

    try {
      const places = await searchJabalpurPlaces(query);
      if (target === 'start') {
        setStartResults(places);
        if (places[0]) setStartCoords({ lat: places[0].latitude, lng: places[0].longitude });
      } else {
        setEndResults(places);
        if (places[0]) setEndCoords({ lat: places[0].latitude, lng: places[0].longitude });
      }
    } catch {
      notify('error', t.routes.serviceUnavailable);
    }
  };

  const handleUseCurrentGps = async () => {
    try {
      const pos = await getCurrentBrowserPosition();
      setStartCoords({ lat: pos.latitude, lng: pos.longitude });
      setStartText(`${pos.latitude.toFixed(4)}, ${pos.longitude.toFixed(4)}`);
      notify('success', language === 'hi' ? 'GPS स्थान सेट किया गया।' : 'GPS starting point set.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleFindRoutes = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingRoutes(true);
    setRouteError('');
    try {
      const evaluated = await fetchRoutesWithWaterloggingCheck(startCoords, endCoords, reports);
      setRoutes(evaluated);
      setSelectedRouteIdx(0);
    } catch {
      setRouteError(t.routes.serviceUnavailable);
      setRoutes([]);
    } finally {
      setLoadingRoutes(false);
    }
  };

  const polylines: RoutePolylineOverlay[] = routes.map((r) => ({
    index: r.index,
    coordinates: r.coordinates,
    color: r.criticalCount > 0 ? '#E5484D' : r.hazards.length > 0 ? '#F08A35' : '#2878F0',
    isSelected: r.index === selectedRouteIdx,
  }));

  const selectedRoute = routes[selectedRouteIdx] ?? null;

  const content = (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
          {t.routes.title}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">{t.routes.subtitle}</p>
      </div>

      {/* Permanent Route Safety Disclaimer */}
      <div className="rounded-2xl border border-[#E7B93E]/60 bg-[#E7B93E]/15 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#9A4704] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-semibold text-[#7A5B00]">{t.routes.disclaimer}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={(e) => void handleFindRoutes(e)}
            className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#182438]">{t.routes.startLabel}</label>
                <button
                  type="button"
                  onClick={() => void handleUseCurrentGps()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878F0] hover:underline"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{t.routes.useCurrentStart}</span>
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="jabalpur-route-places"
                  value={startText}
                  onChange={(e) => setStartText(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm focus:border-[#2878F0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void resolvePlace(startText, 'start')}
                  className="rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-2 text-xs font-bold text-[#182438]"
                  aria-label="Search start location"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
              {startResults.length > 0 && (
                <div className="mt-1 rounded-xl border border-[#E8EDF4] bg-white max-h-32 overflow-y-auto">
                  {startResults.map((p) => (
                    <button
                      key={p.displayName}
                      type="button"
                      onClick={() => {
                        setStartText(p.displayName.split(',')[0]);
                        setStartCoords({ lat: p.latitude, lng: p.longitude });
                        setStartResults([]);
                      }}
                      className="block w-full text-left px-3 py-1.5 text-xs hover:bg-[#F4F7FB]"
                    >
                      {p.displayName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-1">
                {t.routes.destLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="jabalpur-route-places"
                  value={endText}
                  onChange={(e) => setEndText(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm focus:border-[#2878F0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void resolvePlace(endText, 'end')}
                  className="rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-2 text-xs font-bold text-[#182438]"
                  aria-label="Search destination"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
              {endResults.length > 0 && (
                <div className="mt-1 rounded-xl border border-[#E8EDF4] bg-white max-h-32 overflow-y-auto">
                  {endResults.map((p) => (
                    <button
                      key={p.displayName}
                      type="button"
                      onClick={() => {
                        setEndText(p.displayName.split(',')[0]);
                        setEndCoords({ lat: p.latitude, lng: p.longitude });
                        setEndResults([]);
                      }}
                      className="block w-full text-left px-3 py-1.5 text-xs hover:bg-[#F4F7FB]"
                    >
                      {p.displayName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <datalist id="jabalpur-route-places">
              {JABALPUR_EXAMPLE_LOCALITIES.map((l) => (
                <option key={l.name_en} value={l.name_en} />
              ))}
            </datalist>

            <button
              type="submit"
              disabled={loadingRoutes}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] py-3 px-4 text-sm font-bold text-white transition disabled:opacity-50"
            >
              <Navigation className="w-4 h-4" />
              <span>{loadingRoutes ? t.common.loading : t.routes.findRoutes}</span>
            </button>
          </form>

          {routeError && (
            <div className="rounded-2xl bg-[#E5484D]/10 border border-[#E5484D]/30 p-4 text-xs text-[#9E1C20]">
              {routeError}
            </div>
          )}

          {routes.length > 0 && (
            <div className="space-y-3">
              {routes.map((r) => (
                <button
                  key={r.index}
                  type="button"
                  onClick={() => setSelectedRouteIdx(r.index)}
                  className={`w-full text-left rounded-2xl border p-4 transition space-y-2 ${
                    selectedRouteIdx === r.index
                      ? 'border-[#2878F0] bg-white shadow-card'
                      : 'border-[#E8EDF4] bg-white/80 hover:border-[#2878F0]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[#182438]">
                      <RouteIcon className="w-4 h-4 text-[#2878F0]" />
                      {t.routes.routeOption} {r.index + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        r.criticalCount > 0
                          ? 'bg-[#E5484D]/15 text-[#9E1C20]'
                          : r.hazards.length > 0
                          ? 'bg-[#F08A35]/15 text-[#9A4704]'
                          : 'bg-[#20A779]/15 text-[#126B4D]'
                      }`}
                    >
                      {r.hazards.length} {t.routes.hazardsFound}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#64748B]">
                    <span>
                      {t.routes.distance}: {(r.distanceMeters / 1000).toFixed(1)} km
                    </span>
                    <span>
                      {t.routes.estDrive}: {Math.max(1, Math.round(r.durationSeconds / 60))} min
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {selectedRoute && (
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <h2 className="font-display text-sm font-bold text-[#182438]">
                {t.routes.hazardsFound} ({selectedRoute.hazards.length})
              </h2>
              {selectedRoute.hazards.length === 0 ? (
                <p className="text-xs text-[#126B4D] bg-[#20A779]/10 rounded-xl p-3">
                  {t.routes.noReportedHazards}
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedRoute.affectedLocalities.length > 0 && (
                    <div className="text-xs text-[#64748B]">
                      <strong>{t.routes.affectedAreas}:</strong>{' '}
                      {selectedRoute.affectedLocalities.join(', ')}
                    </div>
                  )}
                  {selectedRoute.hazards.map((h) => (
                    <div key={h.report.id} className="rounded-xl border border-[#E8EDF4] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#182438]">{h.report.locality}</span>
                        <SeverityBadge severity={h.report.severity} />
                      </div>
                      <p className="text-[#64748B]">{h.report.description}</p>
                      <div className="text-[11px] text-[#64748B]">
                        ~{h.closestDistanceMeters}m from route
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <WaterloggingMap
            reports={reports}
            center={JABALPUR_CENTER}
            zoom={12}
            heightClass="h-[520px]"
            routes={polylines}
          />
        </div>
      </div>
    </div>
  );

  if (user) {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-8">{content}</main>
      <Footer />
    </div>
  );
};
