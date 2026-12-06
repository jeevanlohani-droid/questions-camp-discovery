import { Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProfileForm } from "@/components/family-dashboard";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatDates, formatPrice } from "@/lib/marketplace";
import type { Role } from "@/lib/role-data";
import type { WorkspaceSection } from "@/lib/portal-navigation";

type WorkspaceData = {
  listings: Tables<"listings">[];
  requests: Tables<"booking_requests">[];
  students: Tables<"student_records">[];
  completions: Tables<"student_course_completions">[];
  enrollments: Tables<"enrollments">[];
  branches: Tables<"center_branches">[];
  teachers: Tables<"center_teachers">[];
  profiles: Tables<"profiles">[];
  roles: Tables<"user_roles">[];
};

export const workspacePaymentsQuery = (userId: string, role: Role) =>
  queryOptions({
    queryKey: ["workspace-payments", userId, role],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select(
          "id,status,kind,environment,created_at,locked_monthly_cents,months,student_record_id",
        )
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

function ContactAction({ subject }: { subject: string }) {
  return (
    <Button asChild variant="outline" size="sm" className="mt-3">
      <a href={`mailto:info@questionscamp.com?subject=${encodeURIComponent(subject)}`}>
        <Mail className="size-4" />
        Contact Questions Camp
      </a>
    </Button>
  );
}

export function WorkspaceSections({
  data,
  userId,
  role,
  section,
}: {
  data: WorkspaceData;
  userId: string;
  role: Role;
  section: WorkspaceSection;
}) {
  const profile = data.profiles.find((p) => p.id === userId);
  if (section === "onboarding")
    return (
      <>
        <div className="portal-list bg-card">
          {[
            {
              title: "Center profile",
              done: Boolean(profile?.display_name && profile.city),
              section: "settings",
            },
            { title: "Locations & branches", done: data.branches.length > 0, section: "schedule" },
            { title: "Teaching staff", done: data.teachers.length > 0, section: "teachers" },
            { title: "First class", done: data.listings.length > 0, section: "listings" },
          ].map((step, index) => (
            <div className="portal-list-row" key={step.title}>
              <span className="portal-step">
                {step.done ? <CheckCircle2 className="size-4 text-primary" /> : index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <b>{step.title}</b>
                <p className="text-xs text-muted-foreground">
                  {step.done ? "Added" : "To complete"}
                </p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link to="/views/$role/$section" params={{ role, section: step.section }}>
                  Open
                </Link>
              </Button>
            </div>
          ))}
        </div>
        <section className="portal-workspace-section">
          <h2>Documents & agreement</h2>
          <p className="text-muted-foreground">
            Center document uploads and agreement signing are not connected yet.
          </p>
          <ContactAction subject="Center onboarding" />
        </section>
      </>
    );
  if (section === "schedule")
    return (
      <section className="portal-workspace-section">
        <h2>Class schedule</h2>
        <div className="portal-list bg-card">
          {data.listings.map((listing) => (
            <div className="portal-list-row" key={listing.id}>
              <CalendarDays className="size-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <b>{listing.title}</b>
                <p className="text-xs text-muted-foreground">
                  {listing.schedule || "Schedule to be confirmed"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDates(listing.start_date, listing.end_date)} ·{" "}
                  {data.branches.find((b) => b.id === listing.branch_id)?.name ||
                    listing.location ||
                    "Location to be confirmed"}
                </p>
              </div>
              <span className="portal-pill capitalize">{listing.status}</span>
              <Button asChild size="sm" variant="outline">
                <Link to="/manage/$id" params={{ id: listing.id }}>
                  Edit class
                </Link>
              </Button>
            </div>
          ))}
          {!data.listings.length && (
            <p className="p-4 text-muted-foreground">No classes scheduled yet.</p>
          )}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Room management is not connected yet.</p>
      </section>
    );
  if (section === "approvals")
    return (
      <>
        <section className="portal-workspace-section">
          <h2>Linked teaching staff</h2>
          <div className="portal-list bg-card">
            {data.teachers.map((teacher) => (
              <div className="portal-list-row" key={teacher.id}>
                <div className="min-w-0 flex-1">
                  <b>
                    {data.profiles.find((p) => p.id === teacher.teacher_id)?.display_name ||
                      "Teacher"}
                  </b>
                </div>
                <span className="portal-pill">Linked teacher account</span>
              </div>
            ))}
            {!data.teachers.length && (
              <p className="p-4 text-muted-foreground">No linked teachers yet.</p>
            )}
          </div>
        </section>
        <div className="portal-empty">
          <h2>Background checks & admission review</h2>
          <p>
            This review workflow is not connected yet. Teacher certification remains reviewed by
            Questions Camp.
          </p>
          <ContactAction subject="Teacher admission review" />
        </div>
      </>
    );
  if (section === "settings")
    return (
      <section>
        <h2 className="font-bold">Center profile</h2>
        <ProfileForm userId={userId} />
      </section>
    );
  if (section === "documents")
    return (
      <div className="portal-empty">
        <h2>Documents & partner agreement</h2>
        <p>Center document uploads, renewals and agreement signing are not connected yet.</p>
        <ContactAction subject="Center documents and partner agreement" />
      </div>
    );
  if (section === "reports")
    return (
      <>
        <div className="portal-kpis">
          <div className="portal-kpi">
            <strong>{data.listings.length}</strong>
            <span>Classes</span>
          </div>
          <div className="portal-kpi">
            <strong>
              {
                data.enrollments.filter((e) => data.listings.some((l) => l.id === e.listing_id))
                  .length
              }
            </strong>
            <span>Enrolments</span>
          </div>
          <div className="portal-kpi">
            <strong>{data.requests.filter((r) => r.status === "pending").length}</strong>
            <span>Pending requests</span>
          </div>
        </div>
        <h2 className="mb-3 font-bold">Class status board</h2>
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Enrolled</th>
                <th>Course completions</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.listings.map((listing) => {
                const ids = new Set(
                  data.enrollments
                    .filter((e) => e.listing_id === listing.id)
                    .map((e) => e.student_record_id),
                );
                return (
                  <tr key={listing.id}>
                    <td>{listing.title}</td>
                    <td>{ids.size}</td>
                    <td>
                      {
                        data.completions.filter(
                          (c) => c.course_id === listing.course_id && ids.has(c.student_record_id),
                        ).length
                      }
                    </td>
                    <td className="capitalize">{listing.status}</td>
                  </tr>
                );
              })}
              {!data.listings.length && (
                <tr>
                  <td colSpan={4}>No classes yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  if (section === "billing") return <WorkspaceBilling data={data} userId={userId} role={role} />;
  if (section === "messages")
    return (
      <>
        <h2 className="mb-3 font-bold">Enrolment correspondence</h2>
        <div className="portal-list bg-card">
          {data.requests.map((request) => (
            <div className="portal-list-row items-start" key={request.id}>
              <Mail className="size-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <b>{request.child_name}</b>
                <p className="text-xs text-muted-foreground">
                  {data.listings.find((l) => l.id === request.listing_id)?.title ||
                    "Course request"}
                </p>
                {request.message && <p className="mt-2 whitespace-pre-line">{request.message}</p>}
                {request.provider_note && (
                  <p className="mt-2 text-muted-foreground">
                    Provider note: {request.provider_note}
                  </p>
                )}
              </div>
              <Button asChild variant="outline" size="sm">
                <a href={`mailto:${encodeURIComponent(request.contact_email)}`}>Email family</a>
              </Button>
            </div>
          ))}
          {!data.requests.length && (
            <p className="p-4 text-muted-foreground">No enrolment correspondence yet.</p>
          )}
        </div>
        <div className="portal-workspace-section">
          <h2>Program notices</h2>
          <p className="text-muted-foreground">
            Bulk notices and scheduled messages are not connected yet.
          </p>
        </div>
      </>
    );
  if (section === "email") return <EmailComposer />;
  if (section === "automations")
    return (
      <>
        <h2 className="mb-3 font-bold">Current learning reminders</h2>
        <div className="portal-list bg-card">
          <div className="portal-list-row">
            <div className="min-w-0 flex-1">
              <b>Quarterly Curiosity Compass refresh</b>
              <p className="text-xs text-muted-foreground">
                Enrolled families receive a reminder about two weeks before the retake window and
                when it opens.
              </p>
            </div>
            <span className="portal-pill">Daily check</span>
          </div>
        </div>
        <section className="portal-workspace-section">
          <h2>Between-session engagement</h2>
          <p className="text-muted-foreground">
            Attendance triggers, worksheet nudges and cadence editing are not connected yet.
          </p>
        </section>
      </>
    );
  if (section === "compliance")
    return (
      <>
        <div className="portal-list bg-card">
          <div className="portal-list-row">
            <div className="min-w-0 flex-1">
              <b>Teacher certification & onboarding review</b>
              <p className="text-xs text-muted-foreground">
                Review submitted documents and facilitator endorsements.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link
                to="/views/$role/$section"
                params={{ role: "admin", section: "certifications" }}
              >
                Review
              </Link>
            </Button>
          </div>
        </div>
        <section className="portal-workspace-section">
          <h2>Consent & oversight</h2>
          <p className="text-muted-foreground">
            A program-wide consent register and audit dashboard are not connected yet.
          </p>
        </section>
      </>
    );
  return null;
}

function WorkspaceBilling({
  data,
  userId,
  role,
}: {
  data: WorkspaceData;
  userId: string;
  role: Role;
}) {
  const { data: payments } = useSuspenseQuery(workspacePaymentsQuery(userId, role));
  return (
    <>
      <h2 className="mb-3 font-bold">Course & Compass payments</h2>
      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Learner</th>
              <th>Purchase</th>
              <th>Locked course price</th>
              <th>Status</th>
              <th>Mode</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td>
                  {data.students.find((s) => s.id === payment.student_record_id)?.name || "Learner"}
                </td>
                <td>{payment.kind === "course" ? "Course" : "Curiosity Compass"}</td>
                <td>
                  {payment.locked_monthly_cents == null
                    ? "—"
                    : formatPrice(payment.locked_monthly_cents, "month", payment.months)}
                </td>
                <td className="capitalize">{payment.status.replaceAll("_", " ")}</td>
                <td className="capitalize">{payment.environment}</td>
              </tr>
            ))}
            {!payments.length && (
              <tr>
                <td colSpan={5}>No payment records available to this account.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <section className="portal-workspace-section">
        <h2>
          {role === "center"
            ? "Center subscription & family invoices"
            : "Center subscriptions & invoice runs"}
        </h2>
        <p className="text-muted-foreground">
          Center seat plans and invoice generation are not connected yet.
        </p>
      </section>
    </>
  );
}

function EmailComposer() {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  return (
    <form
      className="max-w-2xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="workspace-email-to">To</Label>
        <Input
          id="workspace-email-to"
          type="email"
          required
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="workspace-email-subject">Subject</Label>
        <Input
          id="workspace-email-subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="workspace-email-body">Message</Label>
        <Textarea
          id="workspace-email-body"
          rows={6}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>
      <Button type="submit">
        <Mail className="size-4" />
        Open in email app
      </Button>
    </form>
  );
}
