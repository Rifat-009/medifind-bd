import assert from 'node:assert/strict';
import {
  haversineDistanceKm,
  isValidBangladeshCoordinate,
  safeUrl,
} from '../src/lib/utils';
import {
  findPotentialDuplicates,
  parseCsv,
  validateFacilityImport,
} from '../src/lib/importParser';
import { SEED_FACILITIES } from '../src/data/seedData';
import {
  VERIFIED_BLOOD_BANKS,
  daysUntilEligible,
  isEligibleToDonate,
} from '../src/data/bloodBanks';
import {
  DISEASE_CATEGORIES,
  REGIONAL_DOCTOR_HOTLINES,
  VERIFIED_DOCTORS,
} from '../src/data/verifiedDoctors';

// 1. Safe URL validation
assert.equal(safeUrl('https://dmc.gov.bd'), 'https://dmc.gov.bd');
assert.equal(safeUrl('tel:999'), 'tel:999');
assert.equal(safeUrl('javascript:alert(1)'), null);

// 2. Bangladesh coordinate bounds
assert.equal(isValidBangladeshCoordinate(23.7259, 90.3976), true); // Dhaka
assert.equal(isValidBangladeshCoordinate(51.5074, -0.1278), false); // London

// 3. Haversine straight-line distance sanity (DMCH to CMCH ~ 212-220 km)
const dist = haversineDistanceKm(23.7259, 90.3976, 22.3591, 91.8304);
assert.ok(dist > 200 && dist < 230, `Expected Dhaka-Chattogram ~214km, got ${dist}`);

// 4. CSV parsing with quoted commas
const csv = [
  'name_en,division,district,upazila,ownership,latitude,longitude',
  '"Test Clinic, North",Dhaka,Dhaka,Uttara,Private,23.87,90.39',
  'Bad Coord Hospital,Khulna,Khulna,Sonadanga,Government,99.0,10.0',
  ',Sylhet,Sylhet,Sadar,Government,,',
  'Dhaka Medical College Hospital,Dhaka,Dhaka,Shahbagh,Government,23.7259,90.3976',
].join('\n');

const rows = parseCsv(csv);
assert.equal(rows.length, 4);

const report = validateFacilityImport(rows, SEED_FACILITIES);
assert.equal(report.totalRows, 4);
assert.equal(report.validRows.length, 2); // Test Clinic + Bad Coord (lat/lon set to null with warning)
assert.equal(report.duplicates.length, 1); // DMCH duplicate skipped
assert.equal(report.invalidCoordinates.length, 1); // Bad Coord flagged
assert.equal(report.missingFields.length, 1); // Missing name_en flagged

// 5. Duplicate detector
const dupPairs = findPotentialDuplicates(SEED_FACILITIES);
assert.ok(Array.isArray(dupPairs));

// 6. Blood banks & 90-day donor eligibility checks
assert.ok(VERIFIED_BLOOD_BANKS.length >= 15, 'Expected at least 15 verified blood banks');
assert.equal(isEligibleToDonate(null), true);
const recentDate = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
assert.equal(isEligibleToDonate(recentDate), false);
assert.ok(daysUntilEligible(recentDate) > 50 && daysUntilEligible(recentDate) <= 65);
const oldDate = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10);
assert.equal(isEligibleToDonate(oldDate), true);
assert.equal(daysUntilEligible(oldDate), 0);

// 7. Verified doctors & disease coverage checks
assert.ok(VERIFIED_DOCTORS.length >= 45, `Expected >= 45 verified doctors, got ${VERIFIED_DOCTORS.length}`);
assert.ok(REGIONAL_DOCTOR_HOTLINES.length >= 7, 'Expected regional hotlines across divisions');
for (const cat of DISEASE_CATEGORIES) {
  const matched = VERIFIED_DOCTORS.filter((d) => cat.specialties.includes(d.specialty));
  assert.ok(
    matched.length > 0,
    `Disease category "${cat.id}" has no verified specialist doctor mapped`
  );
}

console.log('All MediFind BD logic checks passed.');
