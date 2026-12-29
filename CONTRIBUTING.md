# Contributing to MediFind BD

Thank you for helping improve public healthcare discovery across Bangladesh!

## Golden Rule: Real, Verified Data Only

MediFind BD exists to help real patients and families make informed decisions. Please **never** submit:

- Fictional hospitals, clinics, or diagnostic centres
- Fabricated doctor profiles, qualifications, or BMDC registration numbers
- Fake individual blood donor names or personal phone numbers
- Unverified medicine stock counts or guessed diagnostic test prices

Every new institution, doctor, blood bank, or emergency hotline added to the dataset must include an official public `source_name`, `source_url`, and `last_verified_at` date.

## How to Contribute

1. **Fork & Clone** the repository.
2. **Create a branch** for your change:
   ```bash
   git checkout -b fix/update-chattogram-hospital-phone
   ```
3. **Make your changes** following TypeScript strictness and bilingual (`en` / `bn`) copy conventions.
4. **Verify locally**:
   ```bash
   npm run lint
   npx tsx scripts/verify_logic.ts
   npm run build
   ```
5. **Open a Pull Request** describing what changed and listing official source URLs for any added or updated healthcare data.

## Reporting Outdated Information

You can also report outdated phone numbers, addresses, or closed facilities using the built-in **"Suggest correction"** button directly on any hospital, doctor, pharmacy, or diagnostic card inside the app.

## Maintainer

- **Arafatullah Rifat** — [arafatullahrifat09@gmail.com](mailto:arafatullahrifat09@gmail.com)
