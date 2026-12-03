import { describe, expect, it } from 'vitest';
import {
  normalizeIndianMobile,
  validateEmail,
  validateImageFile,
  validateIndianMobile,
  validatePinCode,
} from '../src/lib/validation';
import {
  findNearbyDuplicateReports,
  formatPublicReporterName,
  haversineDistanceMeters,
} from '../src/lib/geo';
import { evaluateRouteHazards } from '../src/lib/routing';
import { en } from '../src/i18n/en';
import { hi } from '../src/i18n/hi';
import {
  JABALPUR_DISTRICT_BLOCKS,
  JMC_TOTAL_WARDS,
  JMC_WARDS_LIST,
  VERIFIED_EMERGENCY_CONTACTS,
} from '../src/data/jabalpurDirectory';
import type { WaterloggingReport } from '../src/types/database';

function makeReport(overrides: Partial<WaterloggingReport> = {}): WaterloggingReport {
  return {
    id: 'r-1',
    report_code: 'JA-RPT-20261203-00001',
    user_id: 'u-1',
    reporter_display_name: 'Aarav S.',
    location_type: 'urban',
    ward_number: 12,
    village_name: '',
    locality: 'Wright Town',
    street_road: 'Napier Road',
    landmark: 'Near Stadium',
    latitude: 23.1645,
    longitude: 79.9325,
    description: 'Water accumulation near junction',
    severity: 'heavy',
    status: 'submitted',
    verification_status: 'community_reported',
    duplicate_of_report_id: null,
    photo_url: '',
    confirmations_count: 0,
    reported_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('Validation helpers', () => {
  it('validates and normalizes Indian mobile numbers', () => {
    expect(validateIndianMobile('9876543210')).toBe(true);
    expect(validateIndianMobile('+91 98765 43210')).toBe(true);
    expect(validateIndianMobile('12345')).toBe(false);
    expect(normalizeIndianMobile('9876543210')).toBe('+919876543210');
  });

  it('validates PIN codes and emails', () => {
    expect(validatePinCode('482001')).toBe(true);
    expect(validatePinCode('483220')).toBe(true);
    expect(validatePinCode('4820')).toBe(false);
    expect(validateEmail('resident@jabalpur.in')).toBe(true);
    expect(validateEmail('not-an-email')).toBe(false);
  });

  it('validates uploaded image mime types and 5MB size limit', () => {
    const validFile = new File(['abc'], 'flood.jpg', { type: 'image/jpeg' });
    const badType = new File(['abc'], 'script.exe', { type: 'application/octet-stream' });
    const tooBig = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.png', { type: 'image/png' });

    expect(validateImageFile(validFile)).toEqual({ valid: true });
    expect(validateImageFile(badType)).toEqual({ valid: false, reason: 'type' });
    expect(validateImageFile(tooBig)).toEqual({ valid: false, reason: 'size' });
  });
});

describe('Geospatial & duplicate detection', () => {
  it('detects nearby active reports within 200m and ignores resolved ones', () => {
    const activeNear = makeReport({ id: 'near', latitude: 23.1649, longitude: 79.9327, status: 'verified' });
    const resolvedNear = makeReport({ id: 'res', latitude: 23.1646, longitude: 79.9325, status: 'resolved' });
    const farAway = makeReport({ id: 'far', latitude: 23.22, longitude: 80.01, status: 'submitted' });

    const dups = findNearbyDuplicateReports(23.1645, 79.9325, [activeNear, resolvedNear, farAway]);
    expect(dups.map((d) => d.report.id)).toEqual(['near']);
    expect(haversineDistanceMeters(23.1645, 79.9325, 23.1649, 79.9327)).toBeLessThan(100);
  });

  it('masks public reporter names when privacy mode is enabled', () => {
    expect(formatPublicReporterName('Rohan Verma', true)).toBe('Jabalpur Resident');
    expect(formatPublicReporterName('Rohan Verma', false)).toBe('Rohan V.');
  });
});

describe('Route hazard evaluation', () => {
  it('flags active waterlogging near route polyline and skips resolved incidents', () => {
    const coordsLngLat: [number, number][] = [
      [79.9325, 23.1645],
      [79.935, 23.168],
      [79.94, 23.172],
    ];
    const crit = makeReport({
      id: 'crit',
      severity: 'critical',
      locality: 'Wright Town',
      latitude: 23.1646,
      longitude: 79.9326,
    });
    const resolved = makeReport({
      id: 'ok',
      status: 'resolved',
      severity: 'critical',
      latitude: 23.168,
      longitude: 79.935,
    });

    const evalRes = evaluateRouteHazards(coordsLngLat, [crit, resolved], 180);
    expect(evalRes.hazards).toHaveLength(1);
    expect(evalRes.criticalCount).toBe(1);
    expect(evalRes.affectedLocalities).toEqual(['Wright Town']);
  });
});

describe('Bilingual i18n parity & Jabalpur directory integrity', () => {
  it('ensures English and Hindi dictionaries have identical keys', () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        if (Array.isArray(v)) return [`${key}[${v.length}]`];
        if (v && typeof v === 'object') return collectKeys(v as Record<string, unknown>, key);
        return [key];
      });

    expect(collectKeys(hi as unknown as Record<string, unknown>)).toEqual(
      collectKeys(en as unknown as Record<string, unknown>)
    );
  });

  it('provides 79 JMC wards, 7 rural blocks, and verified emergency numbers', () => {
    expect(JMC_TOTAL_WARDS).toBe(79);
    expect(JMC_WARDS_LIST).toHaveLength(79);
    expect(JABALPUR_DISTRICT_BLOCKS).toHaveLength(7);
    expect(VERIFIED_EMERGENCY_CONTACTS.some((c) => c.phone_number === '112')).toBe(true);
    expect(VERIFIED_EMERGENCY_CONTACTS.some((c) => c.phone_number === '108')).toBe(true);
  });
});
