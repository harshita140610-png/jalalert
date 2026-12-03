import { supabase } from './supabase';
import {
  JABALPUR_EXAMPLE_LOCALITIES,
  JABALPUR_EXAMPLE_VILLAGES,
  JMC_WARDS_LIST,
  VERIFIED_EMERGENCY_CONTACTS,
} from '../data/jabalpurDirectory';
import type { EmergencyContact, Locality, Village, Ward } from '../types/database';

export async function fetchWardsDirectory(): Promise<Ward[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('wards')
      .select('*')
      .order('ward_number', { ascending: true });
    if (!error && data && data.length > 0) {
      return data as Ward[];
    }
  }
  return JMC_WARDS_LIST.map((w) => ({
    id: `fallback-ward-${w.ward_number}`,
    ward_number: w.ward_number,
    ward_name_en: w.ward_name_en,
    ward_name_hi: w.ward_name_hi,
    zone_name: 'Jabalpur Municipal Corporation',
    is_verified: false,
    updated_at: '',
  }));
}

export async function fetchVillagesDirectory(): Promise<Village[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('villages')
      .select('*')
      .order('village_name_en', { ascending: true });
    if (!error && data && data.length > 0) {
      return data as Village[];
    }
  }
  return JABALPUR_EXAMPLE_VILLAGES.map((v, idx) => ({
    ...v,
    id: `fallback-village-${idx}`,
  }));
}

export async function fetchLocalitiesDirectory(): Promise<Locality[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('localities')
      .select('*')
      .eq('is_active', true)
      .order('name_en', { ascending: true });
    if (!error && data && data.length > 0) {
      return data as Locality[];
    }
  }
  return JABALPUR_EXAMPLE_LOCALITIES.map((l, idx) => ({
    ...l,
    id: `fallback-loc-${idx}`,
    ward_id: null,
    is_active: true,
  }));
}

export async function fetchEmergencyContacts(): Promise<EmergencyContact[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data as EmergencyContact[];
    }
  }
  return VERIFIED_EMERGENCY_CONTACTS;
}
