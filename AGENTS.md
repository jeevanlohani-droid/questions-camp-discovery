<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Data access uses the browser Supabase client with RLS; public pages load published listings in loaders, signed-in pages live under src/routes/_authenticated (ssr: false). Why: no privileged server work needed yet.
- / is the single branded landing page and full course catalogue; /listings redirects there while /listings/$id remains the enrolment detail. Why: visitors from the main site need one course-discovery page.
- booking_requests integrity (provider_id, allowed status transitions) is enforced by the booking_guard DB trigger, not the UI. Why: clients are untrusted.
- Account type (family/teacher/center) on profiles is display-only, never a permission. Why: privileges must not come from user-editable columns.
- Levels are fixed seed data; courses are admin-editable, level_color set by trigger, positions open-ended. Why: consistent ladder colours as the catalogue grows.
- Level unlock/progress logic lives only in computeJourney (src/lib/program.ts), covered by src/test/journey.test.ts. Why: one source of truth for the unlock-in-order rule.
- profiles.preview_role is a view preference for the top-bar switcher, never a permission. Why: real roles must live in user_roles.
- Student records support children with optional login links; student_course_completions is the progress source for all journeys. Why: children need not have accounts.
- Completion writes use mark_student_complete with database-validated teacher assignment or admin role and prior-level completion. Why: clients and preview roles are untrusted.
- Approved teacher/center/admin access lives in user_roles; role dashboards use RLS-scoped queries and admin-controlled assignment. Why: editable profile fields never grant permissions.
- Accepted child-linked booking requests create enrollments; cancelled/declined requests remove active enrollment. Why: the roster and completion authorization follow real accepted requests.
- Center teacher links require an existing approved teacher account; branch ownership is checked by a listing trigger. Why: centers cannot claim arbitrary accounts or locations.
- Course pricing reads program_pricing by level/modality; sandbox overrides isolated from live; payments lock an immutable price; signed test webhooks prepare the next course under a lock with same provider/modality/branch. Why: no mid-course repricing or duplicate next courses.
- Official visual media is imported through asset pointers and centralized in lib/brand.ts. Why: reuse branding without importing the live site's conflicting catalogue.
- Checkout prices are chosen server-side; card checkout only via qcCardCheckoutAllowed (QC-direct virtual), re-checked with has_role. Why: centers bill families; clients untrusted.
- Payment state lives in public.payments, written only by the signed webhook (src/lib/payments.server.ts) via service role; course plans auto-stop after their month count via subscription cancel_at. Why: fixed-length programs, untrusted clients.
- Compass scoring runs in compass_compute (v9.0 28-item bank, 1–4 scale, item means, bands via compass_band); results inserted only via submit_compass; src/lib/compass.ts mirrors for tests. Why: untrusted clients; one paid Compass = one result.
- Compass results carry respondent (student|parent); submit_compass validates parent/self and consumes payment_id atomically under a household lock, with unique indexes preventing credit reuse; compass_access supplies all UI eligibility. Why: independent respondent histories and paid retakes must not be bypassable or double-spent.
- Compass tier (full vs report-only) is derived from enrollments at read time; DaVinci (src/lib/compass.server.ts) re-checks enrollment server-side. Why: entitlement follows enrollment, not result ownership.
- Compass refresh notifications: one daily SQL job, recipient-only RLS, deduplicated. Why: no duplicate pings.
- PageBack gives history fallback; the questionnaire owns previous-question navigation. Why: safe exits.
- Compass reports share canonical modules; percentiles via compass_report_norms (authorized targets, distinct real respondents, separate cohorts). Why: no fabricated norms.
 - Parent report child selection reuses the RLS-scoped Compass home query and navigates to the latest saved report of the current respondent type, falling back to the other type or the child's Journey when no report exists. Why: each deep dive stays tied to one child and its existing access rules.
- Standalone recommendations reuse shared course cards/catalogue queries and computeJourney for prerequisite checks; enrollment links carry a child ID resolved against the parent's own records. Why: real course options must not bypass the ladder or enroll the wrong child.
- Student/teacher weeks render learning_lessons.full_content via course-week-content; imports preserve lesson IDs and source JSON. Worksheets need owned active enrollment; journals stay private. Why: shared real lessons without lost work or new privileges.
- Teacher training uses fixed prototype content, database-graded sequential courses, private onboarding storage and admin-reviewed endorsement without changing roles. Why: training completion must not grant privileges.
- All role pages share PortalShell; sections use child routes. Why: consistent e2e navigation.
- Child-data writes need parent purpose consent; worksheets make immutable attempts and reviews make validated evidence. Why: DB-enforced privacy/progress.
- DaVinci/free Compass use active_course_enrollment. Why: access ends with the course.
- Centers activate after QC auto-sign + Sign & activate; invoices are agreed monthly tuition × negotiated commission drafts. Why: no client-trusted activation/charges.
- Admin AI agents are admin server functions; only reviewed current course revisions publish. Why: generated content needs approval.
- Emails send only from admin-approved drafts via Resend (email-send.server.ts); hourly job sends scheduled ones. Why: review first.
- Family booking inserts need a signed parent_agreements row (trigger). Why: consent captured at enrolment.
- ETH/Moodle: delivery_links per lesson (admin-managed; teacher guides/plans teacher-only by RLS); launches via launchDelivery (src/lib/eth.functions.ts) re-check active enrollment and HMAC-sign Moodle SSO with MOODLE_SSO_SECRET; results arrive only at /api/public/moodle/activity-result signed with MOODLE_RESULTS_SECRET. Why: Moodle keeps scheduling/live class; learner data stays in the Marketplace.
- Payment records are readable by payer, center providers and admins only, never teachers. Why: teachers are paid offline.
