-- ============================================================================
-- JALALERT – JABALPUR | SEED DATA (AUTHENTIC GEOGRAPHICAL & EMERGENCY RECORDS)
-- ============================================================================
-- Note:
-- 1. No synthetic waterlogging reports or fabricated incidents are seeded.
-- 2. Jabalpur Municipal Corporation has 79 official wards; administrators may
--    update official ward names in Location Management without guessing.
-- 3. Emergency numbers are verified official Jabalpur / MP helplines.
-- ============================================================================

-- 1. Verified Jabalpur Emergency Contacts
INSERT INTO public.emergency_contacts (category, name_en, name_hi, phone_number, description_en, description_hi, is_verified, sort_order)
VALUES
  ('unified', 'Unified Emergency Response (ERSS)', 'एकीकृत आपातकालीन सहायता (ERSS)', '112', '24x7 pan-India emergency helpline for Police, Fire, and Medical emergencies in MP.', 'मध्य प्रदेश में पुलिस, अग्निशमन और चिकित्सा आपातकाल के लिए 24x7 टोल-फ्री नंबर।', true, 10),
  ('police', 'Jabalpur Police Control Room', 'जबलपुर पुलिस नियंत्रण कक्ष', '100', 'Immediate police assistance for law & order or road safety emergencies.', 'कानून व्यवस्था या सड़क सुरक्षा आपातकाल के लिए तत्काल पुलिस सहायता।', true, 20),
  ('ambulance', 'Government Emergency Ambulance', 'सरकारी आपातकालीन एम्बुलेंस', '108', 'Free 24x7 emergency medical ambulance service.', 'निःशुल्क 24x7 आपातकालीन चिकित्सा एम्बुलेंस सेवा।', true, 30),
  ('fire', 'Fire Brigade Emergency', 'अग्निशमन आपातकालीन सेवा', '101', 'Fire & rescue emergency helpline.', 'अग्निशमन एवं बचाव आपातकालीन हेल्पलाइन।', true, 40),
  ('municipal', 'Jabalpur Municipal Corporation (JMC) Call Center', 'नगर निगम जबलपुर (JMC) कॉल सेंटर', '0761-2611111', 'Municipal civic grievances, drainage blockage, water supply & fire control desk.', 'जल निकासी अवरोध, सीवरेज, जल आपूर्ति एवं नगर निगम शिकायत केंद्र।', true, 50),
  ('disaster', 'Jabalpur Smart City Control Center', 'जबलपुर स्मार्ट सिटी नियंत्रण कक्ष', '1800-233-0104', 'Toll-free integrated city command & civic monitoring desk.', 'टोल-फ्री एकीकृत शहर कमांड एवं नागरिक निगरानी केंद्र।', true, 60),
  ('electricity', 'MPPKVVCL Electricity Fault Helpline', 'बिजली शिकायत हेल्पलाइन (MPPKVVCL)', '1912', 'Report fallen power lines, transformer sparks, or waterlogging electrical hazards.', 'गिरे हुए बिजली के तार, शॉर्ट सर्किट या जलभराव से जुड़े विद्युत खतरे की सूचना दें।', true, 70),
  ('helpline', 'Chief Minister Helpline (MP)', 'मुख्यमंत्री हेल्पलाइन (मध्य प्रदेश)', '181', 'State administrative grievance and civic escalation helpline.', 'राज्य प्रशासनिक एवं नागरिक शिकायत निवारण हेल्पलाइन।', true, 80),
  ('helpline', 'Child Helpline', 'चाइल्ड हेल्पलाइन', '1098', '24x7 emergency helpline for children in distress.', 'संकट में बच्चों के लिए 24x7 आपातकालीन हेल्पलाइन।', true, 90)
ON CONFLICT DO NOTHING;

-- 2. Jabalpur Municipal Corporation 79 Wards (Official Ward Numbers 1–79; Admin-editable names)
INSERT INTO public.wards (ward_number, ward_name_en, ward_name_hi, zone_name, is_verified)
SELECT
  gs,
  'JMC Ward ' || gs,
  'नगर निगम वार्ड ' || gs,
  'Jabalpur Municipal Corporation',
  false
FROM generate_series(1, 79) AS gs
ON CONFLICT (ward_number) DO NOTHING;

-- 3. Well-Known Jabalpur Urban Localities (Example Locations — NOT confirmed flood hotspots)
INSERT INTO public.localities (name_en, name_hi, location_type, block_name, pin_code, latitude, longitude, is_verified)
VALUES
  ('Adhartal', 'अधारताल', 'urban', 'Jabalpur', '482004', 23.2089, 79.9472, true),
  ('Gohalpur', 'गोहलपुर', 'urban', 'Jabalpur', '482002', 23.1869, 79.9367, true),
  ('Wright Town', 'राइट टाउन', 'urban', 'Jabalpur', '482002', 23.1645, 79.9325, true),
  ('Vijay Nagar', 'विजय नगर', 'urban', 'Jabalpur', '482002', 23.1844, 79.9145, true),
  ('Ranjhi', 'रांझी', 'urban', 'Jabalpur', '482005', 23.1995, 80.0022, true),
  ('Sadar', 'सदर', 'urban', 'Jabalpur', '482001', 23.1536, 79.9514, true),
  ('Napier Town', 'नेपियर टाउन', 'urban', 'Jabalpur', '482001', 23.1636, 79.9408, true),
  ('Madan Mahal', 'मदन महल', 'urban', 'Jabalpur', '482002', 23.1563, 79.9182, true),
  ('Gorakhpur', 'गोरखपुर', 'urban', 'Jabalpur', '482001', 23.1494, 79.9327, true),
  ('Damoh Naka', 'दमोह नाका', 'urban', 'Jabalpur', '482002', 23.1786, 79.9277, true),
  ('Civil Lines', 'सिविल लाइंस', 'urban', 'Jabalpur', '482001', 23.1684, 79.9562, true),
  ('Garha', 'गढ़ा', 'urban', 'Jabalpur', '482003', 23.1518, 79.8981, true),
  ('Khamaria', 'खमरिया', 'urban', 'Jabalpur', '482005', 23.2094, 80.0252, true),
  ('Gwarighat', 'ग्वारीघाट', 'urban', 'Jabalpur', '482008', 23.1095, 79.9265, true),
  ('Tilwara Ghat', 'तिलवारा घाट', 'urban', 'Jabalpur', '482003', 23.1112, 79.8732, true),
  ('Bhedaghat', 'भेड़ाघाट', 'rural', 'Shahpura', '483053', 23.1319, 79.8012, true)
ON CONFLICT (name_en) DO NOTHING;

-- 4. Jabalpur District Rural Blocks Directory (Verified 7 Blocks; Gram Panchayats admin-updatable)
INSERT INTO public.villages (village_name_en, village_name_hi, gram_panchayat, block_name, tehsil, pin_code, latitude, longitude, is_verified)
VALUES
  ('Bhedaghat', 'भेड़ाघाट', 'Bhedaghat', 'Shahpura', 'Shahpura', '483053', 23.1319, 79.8012, true),
  ('Panagar', 'पनागर', 'Panagar', 'Panagar', 'Panagar', '483220', 23.2974, 79.9927, true),
  ('Patan', 'पाटन', 'Patan', 'Patan', 'Patan', '483113', 23.2856, 79.6873, true),
  ('Sihora', 'सिहोरा', 'Sihora', 'Sihora', 'Sihora', '483225', 23.4856, 80.1103, true),
  ('Majholi', 'मझौली', 'Majholi', 'Majholi', 'Majholi', '483336', 23.4979, 79.9189, true),
  ('Shahpura', 'शाहपुरा', 'Shahpura', 'Shahpura', 'Shahpura', '483119', 23.1387, 79.6645, true),
  ('Kundam', 'कुंडम', 'Kundam', 'Kundam', 'Kundam', '483110', 23.2215, 80.3496, true),
  ('Bargi', 'बरगी', 'Bargi', 'Jabalpur', 'Jabalpur', '482051', 22.9895, 79.8825, true)
ON CONFLICT (village_name_en, block_name) DO NOTHING;
