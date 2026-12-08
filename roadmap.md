# Development status
Paused at the owner's request on December 8, 2026. Do not resume development or publish without a new instruction.

# Role dashboards
- [x] Saved children and read-only parent journeys
- [x] Teacher rosters, requests, and authorized completions
- [x] Center teachers, branches, and listings
- [x] Admin users, courses, requests, and completions
- [x] Connected demo accounts and signed-in verification

# Brand, pricing, and payments alignment
- [x] Match official branding and imagery without changing the program ladder or Journey
- [x] Apply level/modality pricing and availability with concrete tests
- [x] Enable Stripe test payments, create products, and verify a paid test enrolment
- [x] Confirm test payment status syncs back after checkout
- [x] Verify booking fallback and desktop/mobile presentation
- [x] Course availability follows published sessions only
- [x] Curiosity Compass included on every course tier

# Stripe production — explicitly held
- [x] Managed sandbox checkout, signed payment read-back and booking fallback verified
- [ ] Live charging, own-account connection and production webhook — wait for explicit owner go-live approval; never use stored live keys during the trial

# Curiosity Compass
- [x] Assessment, saved scoring, report with radar
- [x] Enrolled full profile (DaVinci, retakes, Journey/parent/teacher) vs standalone report + plugs
- [x] Post-checkout entry and seeded demo results
- [x] Replace placeholder questions and provisional percentile norms with the authoritative v9.0 bank

# Compass navigation and controlled retakes
- [x] Back controls on every page and previous-question navigation
- [x] Enforce $15 single-result standalone retakes and three-month enrolled windows
- [x] Parent and linked-student refresh notifications via daily checks (up to one day of delivery delay)
- [x] Verify navigation, locks, paid/free retake read-back, backend rejection, and reminder deduplication; do not publish

# Canonical Compass report redesign
- [x] Student dimension breakdown and radar in the specified report style
- [x] Parent child summary layout and enrolled-only teacher class report
- [x] Real respondent percentile norms with a three-respondent minimum (latest unique respondents, separate student/parent cohorts, demo/test accounts excluded)
- [x] Preserve and verify scoring, tier access, comparisons, retakes, and navigation
- [x] Match supplied canonical HTML copy and styling; replace template sample scores/bands/questions with authoritative v9.0 data

# Parent Compass single-child deep dive
- [x] Remove the second-child column and placeholder; use a child-specific title and full-width radar, strengths, and growth areas
- [x] Add a saved-child picker while preserving report versions and existing tier controls
- [x] Verify switching children and desktop/mobile reports; do not publish

# Standalone recommendations and admin pricing
- [x] Show two real course cards on standalone Compass reports, growth match first and ladder-safe next step second
- [x] Add missing admin level/modality price editing and reflect saved prices throughout the catalogue
- [x] Verify parent recommendation links, enrolled exclusion, saved pricing, and administrator-only access
- [x] Report Stripe synchronization requirements without changing Stripe prices; do not publish

# Course-specific listing photography
- [x] Create 15 distinct warm learning photos matched to the fixed course titles
- [x] Use each course's own photo on catalogue, recommendation, and listing views
- [x] Verify image uniqueness, course matching, and desktop/mobile presentation; do not publish

# Single landing and course catalogue page
- [x] Combine the branded opening page, search, full program ladder, and assessments at /
- [x] Redirect the old /listings catalogue while preserving course detail URLs and saved searches
- [x] Update internal course links and verify landing, search, enrolment navigation, and mobile layout; do not publish

# Visible role sign-in
- [x] Add prominent Parent, Student, Teacher, and Center sign-in entry points to the combined landing page
- [x] Verify every role entry reaches the real sign-in page and the desktop/mobile layout remains clear; do not publish

# Uniform three-month course pricing
- [x] Set every virtual course to $80/month and every in-person course to $120/month for three months
- [x] Update saved catalogue and listing terms without changing enrolled course price locks
- [x] Create matching test checkout prices and verify catalogue, duration, checkout configuration, and mobile presentation; do not publish

# Test-only Stripe price changes — corrected per-course policy
- [x] Admin-authorized, retryable test price replacement and immediate new-course pricing; live prices untouched
- [x] Remove date-based switches; save and protect each enrolled course's price for its whole run
- [x] Auto-start the next course at its current price, retaining provider/modality/branch; pause without charging for missing sessions or prerequisites
- [x] Parent next-course cancellation and visible locked course prices
- [x] Verify signed-in checkout, course-boundary test-clock charge, duplicate prevention, cancellation, unavailable-course pauses, and immutability
- [x] Restore original test amounts, remove synthetic clock fixtures, stop verification subscriptions, and preserve the existing course's billing date

# Prototype alignment — Stage 1
- [x] Match global chrome and public welcome/catalogue with real sign-in and retained checkout
- [x] Student home, My Courses, weekly mini-lesson, worksheet/Truth Test, and saved journal
- [x] Connect My Curiosity Profile to real Compass and preserve the fixed Journey
- [x] Verify saved student work, access rules, and desktop/mobile flows; do not publish
- [x] Parent, Teacher, Center, Admin presentation and navigation aligned in the all-profile passes
- [x] Standing AI correction: no Ari in app source; DaVinci only for actively enrolled students, never parent/teacher AI access

# Prototype teacher onboarding and certification stage
- [x] Persist teacher profile and private onboarding documents from the uploaded e2e prototype
- [x] Import the prototype's three training courses and 13 modules, graded quizzes, saved progress, course certificates, and admin-reviewed endorsement
- [x] Verify saved teacher flow, all modules and certificates, private data, database guardrails, admin review, and desktop/mobile; do not publish
- [x] Remaining role navigation aligned; prototype-only operations visibly marked as not connected, without mock records or backend changes

# Teacher dashboard clarity — e2e alignment
- [x] Replace the generic dashboard with the prototype teacher navigation and My Classes list
- [x] Open each real class into its own schedule, roster, guide and booking tools; retain certification
- [x] Verify signed-in class navigation, existing teacher controls and mobile layout; do not publish

# All profiles and pages — e2e dashboard alignment
- [x] Extend the prototype shell and clear section navigation to Parent, Student, Teacher, Center and Admin, including their existing detail pages
- [x] Align dashboard headings, sections and page rhythm without replacing working data, checkout, Compass or access controls
- [x] Verify each signed-in role and desktop/mobile navigation; do not publish

# Full certification course content
- [x] Compare all three courses, lesson text, explainers and quizzes against the uploaded e2e reference — no missing modules; existing differences preserve portal terminology, quarterly refreshes and journal privacy
- [x] Verify all 13 full lessons and 35 quiz questions; expose direct course links on teacher home, expanded lesson notes and refresh-safe course selection

# December 2026 catalogue pricing correction
- [x] Set Virtual L1 to $80/month for 3 months and In-Person L1 to $120/month for 4 months
- [x] Set Virtual L2–L5 to $90/month for 3 months and In-Person L2–L5 to $120/month for 3 months
- [x] Keep Compass at $25 once, standalone retakes at $15, FACT at Contact us, and Compass-included labels unchanged
- [x] Update displayed catalogue/listing terms only; do not change Stripe price objects or existing enrolment price locks
- [x] Verify exact saved/displayed prices and durations; broader alignment/agreement work remains paused and unpublished

# Complete e2e experience alignment
- [x] Match shared chrome and page presentation across public and all five roles
- [x] Align Center and Admin sections with the e2e reference using existing saved features, without importing course content or inventing records
- [x] Verify role navigation and desktop/mobile presentation; preserve all existing access and payment rules; do not publish

# Working e2e workflows
Status: Workflows built and tested with demo accounts. Preserve existing functionality; do not publish. Remaining course source content and approved legal wording are external prerequisites.
- [x] Teacher attendance, session close-out, submitted-work rubric review, feedback, student questions and catch-up follow-ups
- [x] Child-selected parent weekly home, teacher-validated learning growth, attendance and class directions
- [x] Student week selection for loaded lessons, paper worksheet photos, teacher-selected support modes and earned evidence
- [x] Center rooms, endorsed-teacher assignment, screening records, existing-approved-account linking and attendance reports
- [x] Admin deactivation/reactivation, completed-class hours and child-access audit display
- [ ] Complete password recovery through a received email — demo mailbox domain has no mail server; requires a real receiving test mailbox
- [x] Parent-to-admin support conversations, replies, class notices and consent-gated learning-event reminders
- [x] Signing and activation enabled with clearly-labelled draft wording; lawyer-approved text still needed before production
- [x] Invoice centers at a default negotiable 20% per student; record completed-class teacher hours only, with offline teacher payments and no seat subscriptions or Stripe payouts
- [x] Resend approved-draft sending and hourly due-approved-email job; verified sending domain
- [x] Full student content supplied for three courses; remaining courses await source materials
- [x] Verify saved flows and cross-role privacy; teachers cannot read payments or standalone Compass; no publication

# Master specification — Stage 1 classroom save reliability
- [x] Diagnose and fix the teacher-feedback save failure: notification alias collided with an uninitialized trigger record, rolling back reviews
- [x] Repair attendance and session close-out persistence, including accurate save confirmation; capture form/event values before asynchronous saves
- [x] Self-test signed in as the demo teacher; feedback insert/update, rubric/reply, attendance insert/update, 75-minute close-out, catch-up and support read back after refresh
- [x] Stage 1 reported; later approval continued the remaining stages without review pauses

# Master specification — continuous remaining stages
- [x] Stage 2: versioned learning attempts, validated evidence, purpose-specific draft consent and data-rights requests
- [x] Stage 3: Student/Parent saved evidence, questions, weekly progress and consent controls; verify DaVinci expiry
- [x] Stage 4: teacher certification/admission gates, student-specific review and training access
- [x] Stage 5: screened draft agreement auto-sign/counter-sign activation, negotiated commission and per-student invoice drafts
- [x] Stage 6: admin admissions, completed-class hours, invoices, data-rights oversight and deduplicated in-app automation
- [x] Admin Claude-powered author-agent: draft → share for review → edit → publish new courses into catalogue/ladder beyond the original 15; email and invoice agents remain in scope (full weekly lesson authoring remains deferred)
- [x] Signed-in verification for every relevant demo role and regression tests; preserve test Stripe and pricing, no publication

# Final completion run (Dec 6)
- [x] Center invoicing works end to end; parent card checkout limited to QC-direct virtual courses and the Compass (centers bill families)
- [x] Admin full course editing (every field including name)
- [x] Signed-in end-to-end self-test of student, parent, teacher, center, admin; consolidated summary; no publish
- [x] Enrol a demo child in a center class; verify the 20% invoice uses agreed monthly tuition with no parent charge
- [x] Resend sending for approved email drafts (key via secure connection)
- [x] Parental Agreement + T&C with per-purpose consents at the start of enrolment (draft wording)
- [x] Stripe stays TEST only; live keys not connected until explicit go-live

# Uploaded full course content
- [x] Load the supplied Curiosity Launch, Evidence Expedition and Reasoning Rally JSON by slug; preserve saved lesson IDs and all existing business rules
- [x] Show all twelve weeks and complete activities/materials in Student weekly and Teacher guide views
- [x] Verify exact source fidelity, L1/L2/L3 ladder placement and signed-in Teacher guide/Student Journey and existing weekly view; no publication
- [x] Enrolled demo student Maya verified Reasoning Rally weekly content, activities, DaVinci and correct L1/L2/L3 Journey placement

# Plain week links — corrected scope
- [x] No ETH/Ethereum integration: "eth" was a typo; Canopy is the demo learning center
- [x] Remove Moodle sign-in, signed launches and results endpoint; retired legacy storage has no app access
- [x] Keep plain HTTPS teacher guide, course plan, student guide and Zoom links with role/enrollment visibility
- [ ] Add actual operational week/Zoom URLs — waiting on supplied class links; fake verification URLs removed

# Journey verification follow-up
- [x] Stripe TEST $25 standalone Compass and $15 retake; saved parent-observer results and rejected unpaid third submission; no standalone DaVinci/teacher access
- [x] Consent withdrawal blocks Compass submissions, worksheets/journals and DaVinci; class notices reach parents only with communications consent; requested Help replies still arrive
- [x] Canopy room/capacity and Sam Morgan class assignment saved and read back; approved-account linking is idempotent and rejects unknown teachers
- [x] Demo admin account controls, 1 completed session/1.3 hours and child report-access audit exercised
- [x] Parent Help message → admin reply → parent notification verified
- [x] Phone checks at 390×844: parental agreement, consent settings, admin invoice and authoring pages fit without horizontal overflow
- [x] Compass parental agreement and consent checked before initial purchase and retake, in the UI and server; $25 purchase and $15 retake paid with TEST cards and retake result saved
- [ ] Lawyer-approved agreement/consent/T&C wording — awaiting owner-supplied approved text
- [ ] Remaining twelve courses' full lessons — awaiting owner source content
