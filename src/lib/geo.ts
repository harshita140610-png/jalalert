import type { WaterloggingReport } from '../types/database';

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface DuplicateCandidate {
  report: WaterloggingReport;
  distanceMeters: number;
}

/**
 * Finds active (non-resolved, non-rejected, non-duplicate) waterlogging reports
 * within `radiusMeters` (default 200m) reported in the last `hoursWindow` hours.
 */
export function findNearbyDuplicateReports(
  lat: number,
  lon: number,
  existingReports: WaterloggingReport[],
  radiusMeters = 200,
  hoursWindow = 48
): DuplicateCandidate[] {
  const cutoffMs = Date.now() - hoursWindow * 60 * 60 * 1000;
  const candidates: DuplicateCandidate[] = [];

  for (const r of existingReports) {
    if (r.status === 'resolved' || r.status === 'rejected' || r.status === 'duplicate') {
      continue;
    }
    const ts = new Date(r.reported_at || r.created_at).getTime();
    if (Number.isFinite(ts) && ts < cutoffMs) {
      continue;
    }
    const dist = haversineDistanceMeters(lat, lon, r.latitude, r.longitude);
    if (dist <= radiusMeters) {
      candidates.push({ report: r, distanceMeters: Math.round(dist) });
    }
  }

  return candidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

/**
 * Requests browser geolocation explicitly on user action.
 */
export function getCurrentBrowserPosition(
  options: PositionOptions = { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
): Promise<{ latitude: number; longitude: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        reject(new Error(err.message || 'Location permission denied or unavailable.'));
      },
      options
    );
  });
}

/**
 * Masks full names if the user chose privacy protection.
 */
export function formatPublicReporterName(fullName: string, hideName: boolean): string {
  if (hideName || !fullName.trim()) {
    return 'Jabalpur Resident';
  }
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}
