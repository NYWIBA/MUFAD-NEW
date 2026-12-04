# MUFAD — Unified Application Package

**Your Faith. Your Growth. Your Community.**

This package combines the newer MUFAD interface and community-management work with the original NASFAT IBA application modules.

## What is included

- MUFAD premium welcome, Google sign-in and account selection.
- Existing Supabase connection and MUFAD authentication callback.
- General Muslim profile setup and dashboard.
- NASFAT membership and community-unit onboarding.
- Administrator command centre, central monitoring, community units and coordinator tools.
- Original NASFAT IBA pages and assets, including member directory, legacy administration, wing registration and membership tools.
- Qur'an reader and the retained classic Qur'an reader.
- Islamic Centre, prayer times, Adhan, Qibla, Hijri calendar, Duas, Tasbih, 99 Names, Ramadan, Zakat and Islamic learning.
- Nasheed Centre and original audio library code. Existing publication-rights checks are retained; this package does not add new third-party audio.
- Original NASFAT logo and `audio/adhan.ogg`.
- Attendance integrated with the existing `community_unit_events` and `community_unit_attendance` tables, including member check-in, personal history and assigned-unit coordinator attendance management.
- General Chat integrated with the installed approved-account access function, message reporting and platform-admin moderation.
- Original versions of overwritten member/admin dashboards and Qur'an/Islamic Centre pages are retained as `legacy-*.html`.

## Important setup

### 1. Use the existing Supabase backend

The website already contains the Supabase project URL and publishable key from the supplied MUFAD/NASFAT IBA source. **Do not create a new Supabase backend and expect existing accounts to work automatically.**

Create a new local project/repository from this ZIP if desired, but keep the existing Supabase project unless you are deliberately migrating its database, functions, Row Level Security policies, Storage buckets and Google OAuth configuration.

### 2. Existing Supabase schema and final-phase SQL

The final-phase database changes have already been applied to the existing Supabase project and verified by the project owner. The application uses the existing `community_unit_events` and `community_unit_attendance` tables; it does not use the obsolete `attendance_sessions` or `attendance_records` design.

`SUPABASE_COMMUNITY_TOOLS.sql` is now a safety note only. It intentionally contains no executable SQL. **Do not run an older community-tools SQL file, create parallel attendance tables, reset the database or replace the existing schema.**

The application calls the installed Youth Wing coordinator, General Chat and Community Unit attendance RPCs. Live account-level checks must still be completed after deployment.

### 3. Google OAuth redirect

In the existing Supabase Authentication provider settings, retain Google sign-in and make sure the deployed website's `auth-callback.html` URL is in the allowed redirect URLs. For example:

`https://YOUR-DEPLOYED-DOMAIN/auth-callback.html`

Use your real deployed domain; do not copy the example literally.

### 4. Deploy

This is a static HTML/CSS/JavaScript project. Upload the extracted folder contents to the existing GitHub/Render static-site workflow. The `index.html` file is the site entry point.

## Account and membership behaviour

- Existing MUFAD account categories remain `nasfat_member` and `general_muslim`.
- The retained legacy Youth Wing registration flow also supports `wing_registration`.
- The callback checks the newer MUFAD community membership system first and falls back to the original `wing_memberships` / `youth_wings` records for previously approved NASFAT IBA members.
- Existing legacy pages remain available rather than being deleted.

## Validation performed for this package

- Both uploaded source ZIP archives passed ZIP CRC integrity checks.
- All JavaScript files passed `node --check` syntax validation.
- All local `src` and `href` references in the HTML pages were checked.
- All local CSS `url(...)` asset references were checked.
- The new Attendance and General Chat scripts were checked against the IDs in their HTML pages.

## What cannot be verified from a ZIP alone

A static package check cannot sign in to your Google account or execute queries against your private Supabase project. Therefore live authentication, database policies, Storage permissions, Realtime delivery and actual member records still require deployment and testing against your existing Supabase backend.

The database objects required by this package have been checked in the existing Supabase project. Static checks cannot prove live role-based access, report submission, attendance writes or event visibility; those must be tested with real accounts after deployment.

## Qur'an audio note

The supplied MUFAD shared audio player is integrated into the MUFAD Qur'an reader. This project still uses separate HTML pages; ordinary page navigation unloads the current page. A genuinely persistent Qur'an player across separate page navigations requires a later persistent app-shell/SPA integration and must not be assumed to be complete in this ZIP.

## Branding and project decisions retained

- App name: **MUFAD**.
- Tagline: **Your Faith. Your Growth. Your Community.**
- NASFAT IBA remains part of the app's community identity and existing feature set.
- Premium visual direction: restrained emerald/green, ivory and white, refined typography, clear hierarchy and responsive layouts.
- Existing NASFAT IBA logo and audio assets are retained.
- No Lomeyo audio has been added. Existing Nasheed rights/publication checks are retained.# MUFAD — Unified Application Package

**Your Faith. Your Growth. Your Community.**

This package combines the newer MUFAD interface and community-management work with the original NASFAT IBA application modules.

## What is included

- MUFAD premium welcome, Google sign-in and account selection.
- Existing Supabase connection and MUFAD authentication callback.
- General Muslim profile setup and dashboard.
- NASFAT membership and community-unit onboarding.
- Administrator command centre, central monitoring, community units and coordinator tools.
- Original NASFAT IBA pages and assets, including member directory, legacy administration, wing registration and membership tools.
- Qur'an reader and the retained classic Qur'an reader.
- Islamic Centre, prayer times, Adhan, Qibla, Hijri calendar, Duas, Tasbih, 99 Names, Ramadan, Zakat and Islamic learning.
- Nasheed Centre and original audio library code. Existing publication-rights checks are retained; this package does not add new third-party audio.
- Original NASFAT logo and `audio/adhan.ogg`.
- Attendance integrated with the existing `community_unit_events` and `community_unit_attendance` tables, including member check-in, personal history and assigned-unit coordinator attendance management.
- General Chat integrated with the installed approved-account access function, message reporting and platform-admin moderation.
- Original versions of overwritten member/admin dashboards and Qur'an/Islamic Centre pages are retained as `legacy-*.html`.

## Important setup

### 1. Use the existing Supabase backend

The website already contains the Supabase project URL and publishable key from the supplied MUFAD/NASFAT IBA source. **Do not create a new Supabase backend and expect existing accounts to work automatically.**

Create a new local project/repository from this ZIP if desired, but keep the existing Supabase project unless you are deliberately migrating its database, functions, Row Level Security policies, Storage buckets and Google OAuth configuration.

### 2. Existing Supabase schema and final-phase SQL

The final-phase database changes have already been applied to the existing Supabase project and verified by the project owner. The application uses the existing `community_unit_events` and `community_unit_attendance` tables; it does not use the obsolete `attendance_sessions` or `attendance_records` design.

`SUPABASE_COMMUNITY_TOOLS.sql` is now a safety note only. It intentionally contains no executable SQL. **Do not run an older community-tools SQL file, create parallel attendance tables, reset the database or replace the existing schema.**

The application calls the installed Youth Wing coordinator, General Chat and Community Unit attendance RPCs. Live account-level checks must still be completed after deployment.

### 3. Google OAuth redirect

In the existing Supabase Authentication provider settings, retain Google sign-in and make sure the deployed website's `auth-callback.html` URL is in the allowed redirect URLs. For example:

`https://YOUR-DEPLOYED-DOMAIN/auth-callback.html`

Use your real deployed domain; do not copy the example literally.

### 4. Deploy

This is a static HTML/CSS/JavaScript project. Upload the extracted folder contents to the existing GitHub/Render static-site workflow. The `index.html` file is the site entry point.

## Account and membership behaviour

- Existing MUFAD account categories remain `nasfat_member` and `general_muslim`.
- The retained legacy Youth Wing registration flow also supports `wing_registration`.
- The callback checks the newer MUFAD community membership system first and falls back to the original `wing_memberships` / `youth_wings` records for previously approved NASFAT IBA members.
- Existing legacy pages remain available rather than being deleted.

## Validation performed for this package

- Both uploaded source ZIP archives passed ZIP CRC integrity checks.
- All JavaScript files passed `node --check` syntax validation.
- All local `src` and `href` references in the HTML pages were checked.
- All local CSS `url(...)` asset references were checked.
- The new Attendance and General Chat scripts were checked against the IDs in their HTML pages.

## What cannot be verified from a ZIP alone

A static package check cannot sign in to your Google account or execute queries against your private Supabase project. Therefore live authentication, database policies, Storage permissions, Realtime delivery and actual member records still require deployment and testing against your existing Supabase backend.

The database objects required by this package have been checked in the existing Supabase project. Static checks cannot prove live role-based access, report submission, attendance writes or event visibility; those must be tested with real accounts after deployment.

## Qur'an audio note

The supplied MUFAD shared audio player is integrated into the MUFAD Qur'an reader. This project still uses separate HTML pages; ordinary page navigation unloads the current page. A genuinely persistent Qur'an player across separate page navigations requires a later persistent app-shell/SPA integration and must not be assumed to be complete in this ZIP.

## Branding and project decisions retained

- App name: **MUFAD**.
- Tagline: **Your Faith. Your Growth. Your Community.**
- NASFAT IBA remains part of the app's community identity and existing feature set.
- Premium visual direction: restrained emerald/green, ivory and white, refined typography, clear hierarchy and responsive layouts.
- Existing NASFAT IBA logo and audio assets are retained.
- No Lomeyo audio has been added. Existing Nasheed rights/publication checks are retained.