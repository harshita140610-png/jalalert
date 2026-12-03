import type { EmergencyContact, Locality, Village } from '../types/database';

export const JABALPUR_CENTER: [number, number] = [23.1686, 79.9339];

export const JABALPUR_DISTRICT_BLOCKS = [
  'Jabalpur',
  'Kundam',
  'Majholi',
  'Panagar',
  'Patan',
  'Shahpura',
  'Sihora',
] as const;

export const JMC_TOTAL_WARDS = 79;

export const JMC_WARDS_LIST = Array.from({ length: JMC_TOTAL_WARDS }, (_, idx) => ({
  ward_number: idx + 1,
  ward_name_en: `JMC Ward ${idx + 1}`,
  ward_name_hi: `नगर निगम वार्ड ${idx + 1}`,
}));

// Example Jabalpur localities for geographical directory & autocomplete (NOT confirmed flood hotspots)
export const JABALPUR_EXAMPLE_LOCALITIES: Omit<Locality, 'id' | 'ward_id' | 'is_active'>[] = [
  { name_en: 'Adhartal', name_hi: 'अधारताल', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482004', latitude: 23.2089, longitude: 79.9472, is_verified: true },
  { name_en: 'Gohalpur', name_hi: 'गोहलपुर', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482002', latitude: 23.1869, longitude: 79.9367, is_verified: true },
  { name_en: 'Wright Town', name_hi: 'राइट टाउन', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482002', latitude: 23.1645, longitude: 79.9325, is_verified: true },
  { name_en: 'Vijay Nagar', name_hi: 'विजय नगर', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482002', latitude: 23.1844, longitude: 79.9145, is_verified: true },
  { name_en: 'Ranjhi', name_hi: 'रांझी', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482005', latitude: 23.1995, longitude: 80.0022, is_verified: true },
  { name_en: 'Sadar', name_hi: 'सदर', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482001', latitude: 23.1536, longitude: 79.9514, is_verified: true },
  { name_en: 'Napier Town', name_hi: 'नेपियर टाउन', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482001', latitude: 23.1636, longitude: 79.9408, is_verified: true },
  { name_en: 'Madan Mahal', name_hi: 'मदन महल', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482002', latitude: 23.1563, longitude: 79.9182, is_verified: true },
  { name_en: 'Gorakhpur', name_hi: 'गोरखपुर', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482001', latitude: 23.1494, longitude: 79.9327, is_verified: true },
  { name_en: 'Damoh Naka', name_hi: 'दमोह नाका', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482002', latitude: 23.1786, longitude: 79.9277, is_verified: true },
  { name_en: 'Civil Lines', name_hi: 'सिविल लाइंस', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482001', latitude: 23.1684, longitude: 79.9562, is_verified: true },
  { name_en: 'Garha', name_hi: 'गढ़ा', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482003', latitude: 23.1518, longitude: 79.8981, is_verified: true },
  { name_en: 'Khamaria', name_hi: 'खमरिया', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482005', latitude: 23.2094, longitude: 80.0252, is_verified: true },
  { name_en: 'Gwarighat', name_hi: 'ग्वारीघाट', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482008', latitude: 23.1095, longitude: 79.9265, is_verified: true },
  { name_en: 'Tilwara Ghat', name_hi: 'तिलवारा घाट', location_type: 'urban', block_name: 'Jabalpur', pin_code: '482003', latitude: 23.1112, longitude: 79.8732, is_verified: true },
  { name_en: 'Bhedaghat', name_hi: 'भेड़ाघाट', location_type: 'rural', block_name: 'Shahpura', pin_code: '483053', latitude: 23.1319, longitude: 79.8012, is_verified: true },
];

export const JABALPUR_EXAMPLE_VILLAGES: Omit<Village, 'id'>[] = [
  { village_name_en: 'Bhedaghat', village_name_hi: 'भेड़ाघाट', gram_panchayat: 'Bhedaghat', block_name: 'Shahpura', tehsil: 'Shahpura', pin_code: '483053', latitude: 23.1319, longitude: 79.8012, is_verified: true },
  { village_name_en: 'Panagar', village_name_hi: 'पनागर', gram_panchayat: 'Panagar', block_name: 'Panagar', tehsil: 'Panagar', pin_code: '483220', latitude: 23.2974, longitude: 79.9927, is_verified: true },
  { village_name_en: 'Patan', village_name_hi: 'पाटन', gram_panchayat: 'Patan', block_name: 'Patan', tehsil: 'Patan', pin_code: '483113', latitude: 23.2856, longitude: 79.6873, is_verified: true },
  { village_name_en: 'Sihora', village_name_hi: 'सिहोरा', gram_panchayat: 'Sihora', block_name: 'Sihora', tehsil: 'Sihora', pin_code: '483225', latitude: 23.4856, longitude: 80.1103, is_verified: true },
  { village_name_en: 'Majholi', village_name_hi: 'मझौली', gram_panchayat: 'Majholi', block_name: 'Majholi', tehsil: 'Majholi', pin_code: '483336', latitude: 23.4979, longitude: 79.9189, is_verified: true },
  { village_name_en: 'Shahpura', village_name_hi: 'शाहपुरा', gram_panchayat: 'Shahpura', block_name: 'Shahpura', tehsil: 'Shahpura', pin_code: '483119', latitude: 23.1387, longitude: 79.6645, is_verified: true },
  { village_name_en: 'Kundam', village_name_hi: 'कुंडम', gram_panchayat: 'Kundam', block_name: 'Kundam', tehsil: 'Kundam', pin_code: '483110', latitude: 23.2215, longitude: 80.3496, is_verified: true },
  { village_name_en: 'Bargi', village_name_hi: 'बरगी', gram_panchayat: 'Bargi', block_name: 'Jabalpur', tehsil: 'Jabalpur', pin_code: '482051', latitude: 22.9895, longitude: 79.8825, is_verified: true },
];

// Verified Jabalpur / Madhya Pradesh Emergency Helpline Numbers (fallback when DB is unavailable)
export const VERIFIED_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'ec-112',
    category: 'unified',
    name_en: 'Unified Emergency Response (ERSS)',
    name_hi: 'एकीकृत आपातकालीन सहायता (ERSS)',
    phone_number: '112',
    description_en: '24x7 toll-free helpline across Madhya Pradesh for Police, Fire, and Medical emergencies.',
    description_hi: 'मध्य प्रदेश में पुलिस, अग्निशमन और चिकित्सा आपातकाल के लिए 24x7 टोल-फ्री हेल्पलाइन।',
    is_verified: true,
    sort_order: 10,
  },
  {
    id: 'ec-100',
    category: 'police',
    name_en: 'Jabalpur Police Control Room',
    name_hi: 'जबलपुर पुलिस नियंत्रण कक्ष',
    phone_number: '100',
    description_en: 'Immediate police assistance for law & order or critical road safety emergencies.',
    description_hi: 'कानून व्यवस्था या गंभीर सड़क सुरक्षा आपातकाल के लिए तत्काल पुलिस सहायता।',
    is_verified: true,
    sort_order: 20,
  },
  {
    id: 'ec-108',
    category: 'ambulance',
    name_en: 'Government Emergency Ambulance',
    name_hi: 'सरकारी आपातकालीन एम्बुलेंस',
    phone_number: '108',
    description_en: 'Free 24x7 emergency medical ambulance service.',
    description_hi: 'निःशुल्क 24x7 आपातकालीन चिकित्सा एम्बुलेंस सेवा।',
    is_verified: true,
    sort_order: 30,
  },
  {
    id: 'ec-101',
    category: 'fire',
    name_en: 'Fire Brigade Emergency',
    name_hi: 'अग्निशमन आपातकालीन सेवा',
    phone_number: '101',
    description_en: 'Fire & rescue emergency response service.',
    description_hi: 'अग्निशमन एवं बचाव आपातकालीन सेवा।',
    is_verified: true,
    sort_order: 40,
  },
  {
    id: 'ec-jmc',
    category: 'municipal',
    name_en: 'Jabalpur Municipal Corporation (JMC) Call Center',
    name_hi: 'नगर निगम जबलपुर (JMC) कॉल सेंटर',
    phone_number: '0761-2611111',
    description_en: 'JMC civic helpline for drainage, sewerage, municipal fire control, and civic grievances.',
    description_hi: 'जल निकासी, सीवरेज, नगर निगम अग्निशमन एवं नागरिक शिकायतों के लिए JMC हेल्पलाइन।',
    is_verified: true,
    sort_order: 50,
  },
  {
    id: 'ec-smartcity',
    category: 'disaster',
    name_en: 'Jabalpur Smart City Control Center',
    name_hi: 'जबलपुर स्मार्ट सिटी नियंत्रण कक्ष',
    phone_number: '1800-233-0104',
    description_en: 'Toll-free integrated command and civic monitoring center.',
    description_hi: 'टोल-फ्री एकीकृत कमांड एवं नागरिक निगरानी केंद्र।',
    is_verified: true,
    sort_order: 60,
  },
  {
    id: 'ec-1912',
    category: 'electricity',
    name_en: 'MPPKVVCL Electricity Fault Helpline',
    name_hi: 'बिजली शिकायत हेल्पलाइन (MPPKVVCL)',
    phone_number: '1912',
    description_en: 'Report fallen power lines, sparks, or waterlogging-related electrical hazards.',
    description_hi: 'गिरे हुए बिजली के तार, शॉर्ट सर्किट या जलभराव से जुड़े विद्युत खतरे की सूचना दें।',
    is_verified: true,
    sort_order: 70,
  },
  {
    id: 'ec-181',
    category: 'helpline',
    name_en: 'Chief Minister Helpline (MP)',
    name_hi: 'मुख्यमंत्री हेल्पलाइन (मध्य प्रदेश)',
    phone_number: '181',
    description_en: 'Madhya Pradesh citizen grievance and administrative support helpline.',
    description_hi: 'मध्य प्रदेश नागरिक शिकायत एवं प्रशासनिक सहायता हेल्पलाइन।',
    is_verified: true,
    sort_order: 80,
  },
  {
    id: 'ec-1098',
    category: 'helpline',
    name_en: 'Child Helpline',
    name_hi: 'चाइल्ड हेल्पलाइन',
    phone_number: '1098',
    description_en: '24x7 emergency helpline for children in distress.',
    description_hi: 'संकट में बच्चों के लिए 24x7 आपातकालीन हेल्पलाइन।',
    is_verified: true,
    sort_order: 90,
  },
];
