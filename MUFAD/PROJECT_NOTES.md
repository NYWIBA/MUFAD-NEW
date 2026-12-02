# MUFAD Project Notes — Consolidated Build

## Product direction
MUFAD is the main application name. Its tagline is “Your Faith. Your Growth. Your Community.” The app consolidates the original NASFAT IBA work and the newer MUFAD community platform. The objective is to preserve the working modules and improve the presentation, not to replace the application with a reduced demo.

## Visual direction
Use a premium, restrained interface: emerald/green, ivory and white; clean typography; consistent spacing; clear navigation; polished cards and controls; responsive layouts. Avoid loud gradients and decorative colour overload. Keep NASFAT IBA identity where it belongs within the platform.

## Existing backend
The supplied `js/supabase.js` uses the existing project URL and publishable key. Preserve that connection. Existing database schemas, functions, RLS policies, Storage buckets and OAuth configuration are not fully exported in either supplied ZIP, so they cannot be recreated or fully verified from these source archives alone.

## Authentication and accounts
- MUFAD Google authentication is the primary entry point.
- Account selection supports `nasfat_member` and `general_muslim`.
- The retained NASFAT signup page also supports `wing_registration`.
- General Muslim accounts continue through the general profile and general dashboard.
- NASFAT members use the newer MUFAD community membership flow first. If no newer membership exists, the callback checks the original `wing_memberships` and approved `youth_wings` records and routes approved legacy members to `legacy-member-dashboard.html`.
- The original member and admin dashboards are retained as `legacy-member-dashboard.html` and `legacy-admin-dashboard.html`.

## Retained modules
Qur'an; shared audio player integration; prayer times and Adhan; Qibla; Hijri/Islamic calendar; Duas and Adhkar; Tasbih; 99 Names of Allah; Ramadan companion; Zakat calculator; Islamic learning; Nasheed Centre; audio library; member directory; wing registration and membership; announcements/events/audio administration code; MUFAD community units, memberships, coordinators, administrator dashboard and central monitoring.

## Attendance integration
Files: `attendance.html`, `js/attendance.js`, `css/community-tools.css`.
Tables: `community_unit_events`, `community_unit_attendance`, `community_unit_coordinators`, `community_units`, `community_unit_memberships`.
- Members check in through `mufad_check_in_community_event(p_event_id)` during the scheduled event window.
- Platform administrators can view platform-wide attendance; appointed Community Unit coordinators can manage only their assigned units.
- Coordinator attendance writes use `record_community_unit_attendance(...)`, which validates the unit, event, attendance status and approved membership for registered accounts. Guest attendance by name remains supported.
- The obsolete `attendance_sessions` and `attendance_records` design is not used.

## General Chat integration
Files: `general-chat.html`, `js/general-chat.js`, `css/community-tools.css`.
Tables: `general_chat_messages`, `general_chat_reports`.
- Access is checked through `mufad_can_use_general_chat()`.
- The sender name is set by the existing database trigger; the client submits the authenticated user ID and message only.
- Users can report other users' messages; platform administrators can review reports and remove messages under the installed policies.
- Realtime updates are used where the Supabase Realtime publication is enabled, with polling fallback.

## Youth Wing coordinator management
- Platform administration uses the installed `mufad_admin_list_approved_youth_wings`, `mufad_admin_list_wing_coordinator_candidates`, `mufad_admin_list_wing_coordinators` and `mufad_admin_manage_wing_coordinator` RPCs.
- Coordinator appointment/revocation remains server-authorised; coordinator access is validated by `is_wing_admin` against the appointment, approved membership and approved Youth Wing.
- The coordinator workspace retains the assigned-wing membership tools and now links back to the ordinary member portal and other MUFAD modules.

## Supabase migration safety
The final-phase SQL was applied to the existing Supabase project. `SUPABASE_COMMUNITY_TOOLS.sql` is now a non-executable safety note. Do not run old setup SQL or create parallel attendance tables.

## Audio limitation
The shared Qur'an player is available on the Qur'an page. Since the current site is still a collection of separate HTML documents, playback is not guaranteed to continue when navigating to another page. Cross-page persistent playback requires a dedicated persistent shell/SPA architecture.

## Rights and content
Do not add unverified external Nasheed imports. The existing rights-review/publication controls remain in the source. No Lomeyo audio was added in this consolidation. The original `audio/adhan.ogg` and NASFAT logo asset are retained.

## Validation status
Static source checks were performed on both source archives and the merged package. These checks do not substitute for a live sign-in, RLS, database, Storage, Realtime or device test against the actual Supabase project.
