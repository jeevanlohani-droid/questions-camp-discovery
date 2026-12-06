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
- The program ladder (levels, courses) is fixed seed data read-only to the app; listings optionally link to a course via course_id. Why: the catalogue is a fixed 15-course ladder.
- Level unlock/progress logic lives only in computeJourney (src/lib/program.ts), covered by src/test/journey.test.ts. Why: one source of truth for the unlock-in-order rule.
- profiles.preview_role is a view preference for the top-bar switcher, never a permission. Why: real roles must live in user_roles.
- Student records support children with optional login links; student_course_completions is the progress source for all journeys. Why: children need not have accounts.
- Completion writes use mark_student_complete with database-validated teacher assignment or admin role and prior-level completion. Why: clients and preview roles are untrusted.
- Approved teacher/center/admin access lives in user_roles; role dashboards use RLS-scoped queries and admin-controlled assignment. Why: editable profile fields never grant permissions.
- Accepted child-linked booking requests create enrollments; cancelled/declined requests remove active enrollment. Why: the roster and completion authorization follow real accepted requests.
- Center teacher links require an existing approved teacher account; branch ownership is checked by a listing trigger. Why: centers cannot claim arbitrary accounts or locations.
- Course pricing reads program_pricing by level/modality; sandbox overrides and price IDs are isolated from live. Admin-only retryable price changes affect new enrolments only; payments capture an immutable course price. Signed test webhooks prepare the next course under a payment lock, using current tier pricing and the same provider/modality/branch, subject to availability, prerequisites and parent cancellation. Why: no mid-course repricing, live writes, duplicate next courses or unsafe ladder jumps.
- Official visual media is imported through asset pointers and centralized in lib/brand.ts. Why: reuse branding without importing the live site's conflicting catalogue.
- Checkout prices are chosen server-side from the listing's course level + format (coursePriceId); clients never send a price. Why: families must not pick their own tier.
- Payment state lives in public.payments, written only by the signed webhook (src/lib/payments.server.ts) via service role; course plans auto-stop after their month count via subscription cancel_at. Why: fixed-length programs, untrusted clients.
- Compass scoring runs in public.compass_compute (v9.0 Pilot 28-item bank in mixed presentation order, 1–4 scale, dimension = item mean, overall = mean of all items, bands via compass_band on 1-dp rounded score; no percentile) and results are inserted only via submit_compass (checks parent/self plus enrollment or an unused paid Compass); src/lib/compass.ts mirrors scoring for tests. Why: clients are untrusted and one paid Compass = one standalone result.
- Compass results carry respondent (student|parent); submit_compass validates parent/self and consumes payment_id atomically under a household lock, with unique indexes preventing credit reuse; compass_access supplies all UI eligibility. Why: independent respondent histories and paid retakes must not be bypassable or double-spent.
- Compass tier (full vs report-only) is derived from enrollments at read time; DaVinci (src/lib/compass.server.ts) re-checks enrollment server-side. Why: entitlement follows enrollment, not result ownership.
- Compass refresh notifications use one daily SQL job and recipient-only RLS, deduplicated by recipient, result, and phase. Why: reminders are time-based and must reach linked parent/student accounts without duplicate pings.
- PageBack supplies global history fallback; Compass reports return to the list and the questionnaire owns previous-question navigation. Why: direct-entry screens need safe exits without re-entering completed questions.
- Compass reports share canonical-copy and visual modules; percentile reads use compass_report_norms with authorized targets, distinct latest real respondents, separate respondent cohorts and midrank ties; class summaries stay enrolled/RLS-scoped. Why: no fabricated norms or standalone teacher access.
 - Parent report child selection reuses the RLS-scoped Compass home query and navigates to the latest saved report of the current respondent type, falling back to the other type or the child's Journey when no report exists. Why: each deep dive stays tied to one child and its existing access rules.
- Standalone recommendations reuse shared course cards/catalogue queries and computeJourney for prerequisite checks; enrollment links carry a child ID resolved against the parent's own records. Why: real course options must not bypass the ladder or enroll the wrong child.
- Student learning pages share studentLearningQuery under /student; worksheet writes require owned active course enrollment and journals are student-private. Why: prototype screens must persist real work without granting progress or role privileges.
- Teacher training uses fixed prototype content, database-graded sequential courses, private onboarding storage and admin-reviewed endorsement without changing roles. Why: training completion must not grant privileges.
- All role pages share PortalShell; sections use child routes. Why: consistent e2e navigation.
- Child-data writes need parent purpose consent; worksheets make immutable attempts and reviews make validated evidence. Why: DB-enforced privacy/progress.
- DaVinci/free Compass use active_course_enrollment. Why: access ends with the course.
- Centers activate after QC auto-sign + Sign & activate; invoices are agreed monthly tuition × negotiated commission drafts. Why: no client-trusted activation/charges.
- Admin AI agents are admin server functions; only reviewed current course revisions publish. Why: generated content needs approval.
