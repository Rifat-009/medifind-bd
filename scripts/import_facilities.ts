/**
 * MediFind BD — CLI Facility Data Import & Validation Script
 *
 * Usage:
 *   npx tsx scripts/import_facilities.ts path/to/facilities.csv
 *   npx tsx scripts/import_facilities.ts path/to/facilities.json
 *
 * Validates required fields, Bangladesh coordinate bounds (20.5-26.7 N, 88.0-92.8 E),
 * detects duplicate name+district entries, and outputs a structured validation report
 * JSON file ready for review before uploading into Supabase.
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseCsv, validateFacilityImport } from '../src/lib/importParser';

function main() {
  const inputArg = process.argv[2];
  if (!inputArg) {
    console.error('Usage: npx tsx scripts/import_facilities.ts <file.csv|file.json>');
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), inputArg);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`File not found: ${resolvedPath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(resolvedPath, 'utf-8');
  let rawRows: Record<string, unknown>[] = [];

  if (resolvedPath.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      console.error('JSON input must be an array of facility objects.');
      process.exit(1);
    }
    rawRows = parsed;
  } else if (resolvedPath.toLowerCase().endsWith('.csv')) {
    rawRows = parseCsv(content);
  } else {
    console.error('Unsupported file type. Use .csv or .json.');
    process.exit(1);
  }

  const report = validateFacilityImport(rawRows, []);
  console.log('=== MediFind BD Import Validation Report ===');
  console.log(`Total rows:           ${report.totalRows}`);
  console.log(`Valid rows:           ${report.validRows.length}`);
  console.log(`Duplicates skipped:   ${report.duplicates.length}`);
  console.log(`Invalid coordinates:  ${report.invalidCoordinates.length}`);
  console.log(`Missing fields:       ${report.missingFields.length}`);

  const outPath = path.resolve(process.cwd(), 'validated_facilities.json');
  fs.writeFileSync(outPath, JSON.stringify(report.validRows, null, 2), 'utf-8');
  console.log(`Saved validated output to: ${outPath}`);
}

main();
