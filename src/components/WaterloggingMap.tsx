import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { Crosshair, Minus, Plus, AlertTriangle } from 'lucide-react';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import { getCurrentBrowserPosition } from '../lib/geo';
import { useLanguage } from '../i18n/LanguageContext';
import type { WaterloggingReport } from '../types/database';

export interface RoutePolylineOverlay {
  index: number;
  coordinates: [number, number][];
  color: string;
  isSelected?: boolean;
}

interface WaterloggingMapProps {
  reports?: WaterloggingReport[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  enableClustering?: boolean;
  selectedPin?: { lat: number; lng: number; label?: string } | null;
  responderPin?: { lat: number; lng: number; updatedAt?: string } | null;
  routes?: RoutePolylineOverlay[];
  onPickLocation?: (lat: number, lng: number) => void;
  onSelectReport?: (report: WaterloggingReport) => void;
  loading?: boolean;
}

function getMarkerColor(report: WaterloggingReport): string {
  if (report.status === 'resolved') return '#20A779';
  switch (report.severity) {
    case 'critical':
      return '#E5484D';
    case 'heavy':
      return '#F08A35';
    case 'moderate':
      return '#E7B93E';
    case 'minor':
    default:
      return '#35C6D9';
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildReportPinIcon(report: WaterloggingReport): L.DivIcon {
  const color = getMarkerColor(report);
  const isVerified = report.verification_status === 'officially_verified';
  const ring = isVerified ? '#0B1730' : '#FFFFFF';
  return L.divIcon({
    className: 'jalalert-custom-pin',
    html: `<div style="
      width: 24px;
      height: 24px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      background: ${color};
      border: 2.5px solid ${ring};
      box-shadow: 0 3px 10px rgba(11,23,48,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="width:7px;height:7px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -22],
  });
}

export const WaterloggingMap: React.FC<WaterloggingMapProps> = ({
  reports = [],
  center = JABALPUR_CENTER,
  zoom = 12,
  heightClass = 'h-[460px]',
  enableClustering = true,
  selectedPin = null,
  responderPin = null,
  routes = [],
  onPickLocation,
  onSelectReport,
  loading = false,
}) => {
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  const onSelectRef = useRef(onSelectReport);
  const [tileError, setTileError] = useState(false);
  const [locating, setLocating] = useState(false);

  onPickRef.current = onPickLocation;
  onSelectRef.current = onSelectReport;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });
    tileLayer.on('tileload', () => {
      setTileError(false);
    });

    tileLayer.addTo(map);

    const overlayLayer = L.layerGroup().addTo(map);
    overlayLayerRef.current = overlayLayer;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onPickRef.current) {
        onPickRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      clusterLayerRef.current = null;
      overlayLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, mapRef.current.getZoom(), { animate: true });
    }
  }, [center[0], center[1]]);

  // Render waterlogging report markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (clusterLayerRef.current) {
      map.removeLayer(clusterLayerRef.current);
      clusterLayerRef.current = null;
    }

    const layerGroup: L.LayerGroup = enableClustering
      ? L.markerClusterGroup({
          maxClusterRadius: 44,
          iconCreateFunction: (cluster) => {
            const count = cluster.getChildCount();
            return L.divIcon({
              html: `<div class="jalalert-marker-cluster" style="width:34px;height:34px;">${count}</div>`,
              className: '',
              iconSize: L.point(34, 34),
            });
          },
        })
      : L.layerGroup();

    for (const report of reports) {
      if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)) continue;

      const marker = L.marker([report.latitude, report.longitude], {
        icon: buildReportPinIcon(report),
      });

      const wardOrVillage =
        report.location_type === 'urban'
          ? report.ward_number
            ? `Ward ${report.ward_number}`
            : 'Urban'
          : report.village_name || 'Rural';

      const popupHtml = `
        <div style="min-width:210px;max-width:250px;font-family:Plus Jakarta Sans,sans-serif;">
          <div style="font-size:11px;font-weight:700;color:#2878F0;margin-bottom:2px;">${escapeHtml(report.report_code || '')}</div>
          <div style="font-size:13px;font-weight:700;color:#182438;">${escapeHtml(report.locality)} • ${escapeHtml(wardOrVillage)}</div>
          <div style="font-size:11px;color:#64748B;margin:4px 0;">${escapeHtml(t.severity[report.severity])} • ${escapeHtml(t.verification[report.verification_status])}</div>
          <div style="font-size:12px;color:#182438;margin-top:4px;line-height:1.35;">${escapeHtml(report.description.slice(0, 120))}${report.description.length > 120 ? '...' : ''}</div>
          <div style="font-size:10px;color:#64748B;margin-top:6px;">${escapeHtml(new Date(report.reported_at || report.created_at).toLocaleString())}</div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectRef.current?.(report);
      });
      layerGroup.addLayer(marker);
    }

    layerGroup.addTo(map);
    clusterLayerRef.current = layerGroup;
  }, [reports, enableClustering, t]);

  // Render overlays: selected user pin, responder GPS pin, route polylines
  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayLayerRef.current;
    if (!map || !overlay) return;

    overlay.clearLayers();

    if (selectedPin) {
      const userIcon = L.divIcon({
        className: 'jalalert-user-pin',
        html: `<div style="width:18px;height:18px;border-radius:50%;background:#2878F0;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(40,120,240,0.35);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const m = L.marker([selectedPin.lat, selectedPin.lng], { icon: userIcon });
      if (selectedPin.label) {
        m.bindPopup(escapeHtml(selectedPin.label));
      }
      overlay.addLayer(m);
    }

    if (responderPin) {
      const respIcon = L.divIcon({
        className: 'jalalert-responder-pin',
        html: `<div style="width:22px;height:22px;border-radius:50%;background:#0B1730;border:3px solid #35C6D9;box-shadow:0 0 0 5px rgba(53,198,217,0.35);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      const rm = L.marker([responderPin.lat, responderPin.lng], { icon: respIcon });
      rm.bindPopup(
        escapeHtml(
          language === 'hi'
            ? `सक्रिय रिस्पॉन्डर स्थान`
            : `Live Authorised Responder Location`
        )
      );
      overlay.addLayer(rm);
    }

    if (routes.length > 0) {
      const bounds = L.latLngBounds([]);
      for (const route of routes) {
        if (route.coordinates.length === 0) continue;
        const poly = L.polyline(route.coordinates, {
          color: route.color,
          weight: route.isSelected ? 6 : 4,
          opacity: route.isSelected ? 0.92 : 0.55,
          dashArray: route.isSelected ? undefined : '6 6',
        });
        overlay.addLayer(poly);
        route.coordinates.forEach((pt) => bounds.extend(pt));
      }
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36] });
      }
    }
  }, [selectedPin, responderPin, routes, language]);

  const handleLocateMe = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentBrowserPosition();
      mapRef.current?.setView([pos.latitude, pos.longitude], 15, { animate: true });
      if (onPickRef.current) {
        onPickRef.current(pos.latitude, pos.longitude);
      }
    } catch {
      // Permission denied or unavailable; map stays centered safely
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E8EDF4] bg-[#E8EDF4]/60 shadow-card`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Custom Map Controls */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          className="h-9 w-9 rounded-xl bg-white/95 border border-[#E8EDF4] shadow-sm flex items-center justify-center text-[#182438] hover:border-[#2878F0] transition"
          aria-label="Zoom in"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          className="h-9 w-9 rounded-xl bg-white/95 border border-[#E8EDF4] shadow-sm flex items-center justify-center text-[#182438] hover:border-[#2878F0] transition"
          aria-label="Zoom out"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => void handleLocateMe()}
          disabled={locating}
          title={t.map.useMyLocation}
          className="h-9 w-9 rounded-xl bg-white/95 border border-[#E8EDF4] shadow-sm flex items-center justify-center text-[#2878F0] hover:bg-[#2878F0] hover:text-white transition disabled:opacity-60"
          aria-label={t.map.useMyLocation}
        >
          <Crosshair className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {onPickLocation && (
        <div className="absolute bottom-3 left-3 z-[400] rounded-xl bg-[#0B1730]/90 text-white px-3 py-1.5 text-xs font-medium shadow-sm pointer-events-none">
          {t.map.tapMapToSelect}
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 z-[450] bg-white/70 backdrop-blur-[2px] flex items-center justify-center">
          <div className="rounded-xl bg-white border border-[#E8EDF4] px-4 py-2.5 shadow-card flex items-center gap-2.5 text-xs font-semibold text-[#182438]">
            <div className="w-4 h-4 rounded-full border-2 border-[#2878F0] border-t-transparent animate-spin" />
            <span>{t.map.loadingMap}</span>
          </div>
        </div>
      )}

      {tileError && (
        <div className="absolute top-3 left-3 z-[400] max-w-xs rounded-xl bg-white/95 border border-[#E7B93E] px-3 py-2 text-[11px] text-[#7A5B00] flex items-start gap-2 shadow-sm">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F08A35]" />
          <span>
            {language === 'hi'
              ? 'OpenStreetMap टाइल्स लोड नहीं हो पा रहे हैं। कृपया इंटरनेट कनेक्शन जांचें।'
              : 'OpenStreetMap tiles could not load. Check network connectivity.'}
          </span>
        </div>
      )}
    </div>
  );
};
