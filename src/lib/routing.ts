import { haversineDistanceMeters } from './geo';
import type { WaterloggingReport } from '../types/database';

export interface RouteHazardHit {
  report: WaterloggingReport;
  closestDistanceMeters: number;
}

export interface EvaluatedRoute {
  index: number;
  coordinates: [number, number][]; // [lat, lng]
  distanceMeters: number;
  durationSeconds: number;
  hazards: RouteHazardHit[];
  criticalCount: number;
  heavyCount: number;
  moderateCount: number;
  affectedLocalities: string[];
}

export interface GeocodedPlace {
  displayName: string;
  latitude: number;
  longitude: number;
}

const OSRM_BASE =
  (import.meta.env.VITE_OSRM_BASE_URL as string | undefined)?.trim() ||
  'https://router.project-osrm.org';

/**
 * Evaluates a GeoJSON route coordinate list [lng, lat][] against active waterlogging reports.
 * Pure deterministic calculation — never invents safety guarantees.
 */
export function evaluateRouteHazards(
  coordsLngLat: [number, number][],
  activeReports: WaterloggingReport[],
  thresholdMeters = 180
): {
  coordinatesLatLng: [number, number][];
  hazards: RouteHazardHit[];
  criticalCount: number;
  heavyCount: number;
  moderateCount: number;
  affectedLocalities: string[];
} {
  const coordinatesLatLng: [number, number][] = coordsLngLat.map(([lng, lat]) => [lat, lng]);
  const relevantReports = activeReports.filter(
    (r) => r.status !== 'resolved' && r.status !== 'rejected' && r.status !== 'duplicate'
  );

  // Sample route vertices every ~1 step (or cap for huge routes) so intersection is fast & accurate
  const step = coordinatesLatLng.length > 400 ? Math.ceil(coordinatesLatLng.length / 400) : 1;
  const hazards: RouteHazardHit[] = [];
  const localitiesSet = new Set<string>();

  for (const report of relevantReports) {
    let minDistance = Infinity;
    for (let i = 0; i < coordinatesLatLng.length; i += step) {
      const [lat, lng] = coordinatesLatLng[i];
      const d = haversineDistanceMeters(lat, lng, report.latitude, report.longitude);
      if (d < minDistance) minDistance = d;
      if (minDistance <= thresholdMeters / 2) break;
    }
    if (minDistance <= thresholdMeters) {
      hazards.push({ report, closestDistanceMeters: Math.round(minDistance) });
      if (report.locality) localitiesSet.add(report.locality);
    }
  }

  hazards.sort((a, b) => a.closestDistanceMeters - b.closestDistanceMeters);

  return {
    coordinatesLatLng,
    hazards,
    criticalCount: hazards.filter((h) => h.report.severity === 'critical').length,
    heavyCount: hazards.filter((h) => h.report.severity === 'heavy').length,
    moderateCount: hazards.filter((h) => h.report.severity === 'moderate').length,
    affectedLocalities: Array.from(localitiesSet),
  };
}

/**
 * Fetches live driving routes (including alternatives where OSRM supports them)
 * and checks each route against real reported waterlogging incidents.
 */
export async function fetchRoutesWithWaterloggingCheck(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  reports: WaterloggingReport[]
): Promise<EvaluatedRoute[]> {
  const url =
    `${OSRM_BASE}/route/v1/driving/` +
    `${start.lng},${start.lat};${end.lng},${end.lat}` +
    `?alternatives=true&overview=full&geometries=geojson`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Routing service error (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error('No routes returned by routing service.');
  }

  return data.routes.map((route: { geometry: { coordinates: [number, number][] }; distance: number; duration: number }, idx: number) => {
    const evaluated = evaluateRouteHazards(route.geometry.coordinates, reports);
    return {
      index: idx,
      coordinates: evaluated.coordinatesLatLng,
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
      hazards: evaluated.hazards,
      criticalCount: evaluated.criticalCount,
      heavyCount: evaluated.heavyCount,
      moderateCount: evaluated.moderateCount,
      affectedLocalities: evaluated.affectedLocalities,
    };
  });
}

/**
 * Queries OpenStreetMap Nominatim bounded near Jabalpur District for address/place lookup.
 */
export async function searchJabalpurPlaces(query: string): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&limit=5` +
    `&viewbox=79.55,23.55,80.45,22.90&bounded=0` +
    `&q=${encodeURIComponent(`${trimmed}, Jabalpur, Madhya Pradesh, India`)}`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Geocoding service unavailable');
  }
  const items = await res.json();
  if (!Array.isArray(items)) return [];

  return items.map((item: { display_name: string; lat: string; lon: string }) => ({
    displayName: item.display_name,
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  }));
}
