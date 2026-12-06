import { CompassSummary } from "@/components/compass-summary";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, GraduationCap, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { roleDataQuery, type Role } from "@/lib/role-data";
import { computeJourney, ladderQuery } from "@/lib/program";
import { CoursePriceEditor } from "@/components/course-price-editor";
import { TeacherCertificationReview } from "@/components/teacher-certification-review";
import { WorkspaceSections } from "@/components/workspace-sections";
import { AccountControls } from "@/components/account-controls";
import { sectionLabels, type WorkspaceSection } from "@/lib/portal-navigation";

type Data = {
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
function useSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action: () => PromiseLike<{ error: { message: string } | null }>) => {
      const result = await action();
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success("Saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
const selectClass = "h-9 max-w-full rounded-md border border-input bg-card px-3 text-sm";
export function RoleDashboard({
  userId,
  role,
  section = "home",
}: {
  userId: string;
  role: Role;
  section?: WorkspaceSection;
}) {
  const { data } = useSuspenseQuery(roleDataQuery(userId, role));
  if (!data)
    return (
      <div className="portal-page">
        <h1 className="text-xl font-semibold">
          {role[0]?.toUpperCase()}
          {role.slice(1)} dashboard
        </h1>
        <p className="mt-4 text-muted-foreground">
          Your account does not have approved {role} access.
        </p>
        <Button variant="outline" className="mt-5" asChild>
          <Link to="/dashboard">Return to family dashboard</Link>
        </Button>
      </div>
    );
  return (
    <div className="portal-page role-workspace">
      <div className="portal-heading">
        <h1>
          {section === "home"
            ? role === "admin"
              ? "Action center"
              : data.profiles.find((p) => p.id === userId)?.display_name || "Learning Center"
            : role === "admin" && section === "billing"
              ? "Billing & invoices"
              : section === "schedule"
                ? "Locations, rooms & schedule"
                : sectionLabels[section]}
        </h1>
        <p>
          {section === "home"
            ? role === "admin"
              ? "What needs you today."
              : "Your teachers, classes and students."
            : role === "admin"
              ? "Questions Camp · Program-wide"
              : "Your learning center"}
        </p>
      </div>
      {section === "home" && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { icon: GraduationCap, label: "Classes", n: data.listings.length },
              {
                icon: Users,
                label: role === "admin" ? "Users" : "Students",
                n: role === "admin" ? data.profiles.length : data.students.length,
              },
              {
                icon: CheckCircle2,
                label: "Pending requests",
                n: data.requests.filter((r) => r.status === "pending").length,
              },
              {
                icon: MapPin,
                label: role === "center" ? "Branches" : "Completions",
                n: role === "center" ? data.branches.length : data.completions.length,
              },
            ].map((x) => (
              <div
                className="rounded-lg border border-border bg-card p-4 text-center"
                key={x.label}
              >
                <x.icon className="mx-auto size-4 text-primary" />
                <p className="mt-2 text-2xl font-bold">{x.n}</p>
                <p className="text-xs text-muted-foreground">{x.label}</p>
              </div>
            ))}
          </div>
          <section className="mb-5">
            <h2 className="portal-eyebrow mb-3">Needs attention</h2>
            <div className="portal-list bg-card">
              <div className="portal-list-row">
                <CheckCircle2 className="size-5 text-primary" />
                <div className="flex-1">
                  <b>
                    {data.requests.filter((r) => r.status === "pending").length} pending booking
                    requests
                  </b>
                  <p className="text-xs text-muted-foreground">
                    Review new course enrolment requests
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/views/$role/$section" params={{ role, section: "requests" }}>
                    Review
                  </Link>
                </Button>
              </div>
              {role === "admin" && (
                <div className="portal-list-row">
                  <GraduationCap className="size-5 text-primary" />
                  <div className="flex-1">
                    <b>Teacher certification reviews</b>
                    <p className="text-xs text-muted-foreground">
                      Onboarding documents and facilitator endorsements
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/views/$role/$section" params={{ role, section: "certifications" }}>
                      Review
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </section>
          <section>
            <h2 className="portal-eyebrow mb-3">Quick actions</h2>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link
                  to="/views/$role/$section"
                  params={{ role, section: role === "admin" ? "users" : "teachers" }}
                >
                  {role === "admin" ? "Manage accounts" : "Manage teachers"}
                </Link>
              </Button>
              {role !== "admin" && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/manage/new">New class</Link>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <Link
                  to="/views/$role/$section"
                  params={{ role, section: role === "admin" ? "courses" : "listings" }}
                >
                  {role === "admin" ? "Manage courses" : "View classes"}
                </Link>
              </Button>
            </div>
          </section>
        </>
      )}
      {section === "listings" && (
        <>
          <Button asChild size="sm" className="mb-4">
            <Link to="/manage/new">New class</Link>
          </Button>
          <Listings data={data} role={role} />
        </>
      )}
      {section === "requests" && <Requests data={data} admin={role === "admin"} />}
      {section === "students" &&
        (role === "center" ? (
          <div className="portal-list bg-card">
            {data.students.map((s) => (
              <div className="portal-list-row" key={s.id}>
                <Users className="size-4" />
                <div className="flex-1">
                  <b>{s.name}</b>
                  <p className="text-xs text-muted-foreground">
                    {
                      data.enrollments.filter(
                        (e) =>
                          e.student_record_id === s.id &&
                          data.listings.some((l) => l.id === e.listing_id),
                      ).length
                    }{" "}
                    enrolled classes
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/children/$id" params={{ id: s.id }}>
                    View progress
                  </Link>
                </Button>
              </div>
            ))}
            {!data.students.length && (
              <p className="p-4 text-muted-foreground">No enrolled students yet.</p>
            )}
          </div>
        ) : (
          <Roster data={data} admin={role === "admin"} />
        ))}
      {section === "teachers" &&
        (role === "center" ? (
          <Teachers data={data} />
        ) : (
          <UserManagement
            data={{
              ...data,
              profiles: data.profiles.filter((p) =>
                data.roles.some((r) => r.user_id === p.id && r.role === "teacher"),
              ),
            }}
          />
        ))}
      {(section === "branches" || section === "schedule") && (
        <Branches data={data} userId={userId} />
      )}
      {section === "users" && <UserManagement data={data} />}
      {section === "centers" && (
        <UserManagement
          data={{
            ...data,
            profiles: data.profiles.filter((p) =>
              data.roles.some((r) => r.user_id === p.id && r.role === "center"),
            ),
          }}
        />
      )}
      {section === "courses" && <CourseManagement />}
      {section === "certifications" && <TeacherCertificationReview />}
      <WorkspaceSections data={data} userId={userId} role={role} section={section} />
    </div>
  );
}
export function Requests({ data, admin }: { data: Data; admin: boolean }) {
  const save = useSave();
  return (
    <div className="space-y-3">
      {!data.requests.length && <p className="text-muted-foreground">No requests yet.</p>}
      {data.requests.map((r) => (
        <article key={r.id} className="rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <h2 className="font-semibold">{r.child_name}</h2>
              <p className="text-sm text-muted-foreground">
                {data.listings.find((l) => l.id === r.listing_id)?.title ?? "Class"} ·{" "}
                {r.contact_email}
              </p>
              {r.message && <p className="mt-2 text-sm">{r.message}</p>}
            </div>
            {admin ? (
              <select
                className={selectClass}
                aria-label={`Request status for ${r.child_name}`}
                value={r.status}
                disabled={save.isPending}
                onChange={(e) => {
                  const status = e.target.value;
                  save.mutate(() =>
                    supabase.from("booking_requests").update({ status }).eq("id", r.id),
                  );
                }}
              >
                {["pending", "accepted", "declined", "cancelled"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <span className="capitalize font-medium">{r.status}</span>
            )}
          </div>
          {r.status === "pending" && (
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate(() =>
                    supabase.from("booking_requests").update({ status: "accepted" }).eq("id", r.id),
                  )
                }
              >
                Accept
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate(() =>
                    supabase.from("booking_requests").update({ status: "declined" }).eq("id", r.id),
                  )
                }
              >
                Decline
              </Button>
            </div>
          )}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("booking_requests")
                  .update({ provider_note: String(f.get("note") ?? "") })
                  .eq("id", r.id),
              );
            }}
          >
            <Input
              aria-label={`Note for ${r.child_name}`}
              name="note"
              defaultValue={r.provider_note ?? ""}
              placeholder="Provider note"
            />
            <Button size="sm" variant="outline" disabled={save.isPending}>
              Save note
            </Button>
          </form>
        </article>
      ))}
    </div>
  );
}
function Listings({ data, role }: { data: Data; role: Role }) {
  const save = useSave();
  return (
    <div className="space-y-3">
      {!data.listings.length && <p>No listings yet.</p>}
      {data.listings.map((l) => (
        <article
          key={l.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-5"
        >
          <div>
            <h2 className="font-semibold">{l.title}</h2>
            <p className="text-sm capitalize text-muted-foreground">
              {l.status} · {l.location ?? "No location"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {role === "center" && (
              <select
                className={selectClass}
                aria-label={`Branch for ${l.title}`}
                value={l.branch_id ?? ""}
                onChange={(e) => {
                  const b = data.branches.find((b) => b.id === e.target.value);
                  save.mutate(() =>
                    supabase
                      .from("listings")
                      .update({ branch_id: b?.id ?? null, location: b?.address ?? l.location })
                      .eq("id", l.id),
                  );
                }}
              >
                <option value="">No branch</option>
                {data.branches.map((b) => (
                  <option value={b.id} key={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link to="/manage/$id" params={{ id: l.id }}>
                Edit
              </Link>
            </Button>
            {role === "admin" && (
              <select
                className={selectClass}
                aria-label={`Status for ${l.title}`}
                value={l.status}
                onChange={(e) => {
                  const status = e.target.value;
                  save.mutate(() => supabase.from("listings").update({ status }).eq("id", l.id));
                }}
              >
                {["published", "draft", "archived"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
export function Roster({ data, admin }: { data: Data; admin: boolean }) {
  const { data: ladder } = useSuspenseQuery(ladderQuery);
  const save = useSave();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {!data.students.length && (
        <p className="text-muted-foreground">
          Accept a booking request to add a student to your roster.
        </p>
      )}
      {data.students.map((s) => {
        const completed = new Set(
          data.completions.filter((c) => c.student_record_id === s.id).map((c) => c.course_id),
        );
        const j = computeJourney(ladder.levels, ladder.courses, completed);
        const allowed = admin
          ? ladder.courses.filter(
              (c) => !completed.has(c.id) && c.level_number === j.current?.level.number,
            )
          : data.enrollments
              .filter((e) => e.student_record_id === s.id)
              .flatMap((e) => {
                const l = data.listings.find((l) => l.id === e.listing_id);
                return ladder.courses.filter((c) => c.id === l?.course_id && !completed.has(c.id));
              });
        const unique = [...new Map(allowed.map((c) => [c.id, c])).values()];
        return (
          <article key={s.id} className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-2xl font-semibold">{s.name}</h2>
            <p className="mt-1 text-primary">
              {j.totalDone} of {j.totalCourses} courses ·{" "}
              {j.current ? `Level ${j.current.level.number}` : "All levels complete"}
            </p>
            <div className="my-3 space-y-1">
              {data.enrollments
                .filter((e) => e.student_record_id === s.id)
                .map((e) => (
                  <p key={e.id} className="text-sm text-muted-foreground">
                    {data.listings.find((l) => l.id === e.listing_id)?.title ?? "Enrolled class"}
                  </p>
                ))}
            </div>
            <div className="mb-3">
              <CompassSummary studentId={s.id} enrolledOnly />
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link to="/children/$id" params={{ id: s.id }}>
                View journey
              </Link>
            </Button>
            {unique.length > 0 && (
              <form
                className="mt-4 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const course = String(new FormData(e.currentTarget).get("course"));
                  save.mutate(() =>
                    supabase.rpc("mark_student_complete", {
                      _student_id: s.id,
                      _course_id: course,
                    }),
                  );
                }}
              >
                <Label htmlFor={`course-${s.id}`}>Completed course</Label>
                <select id={`course-${s.id}`} name="course" className={`${selectClass} w-full`}>
                  {unique.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <Button disabled={save.isPending} className="w-full">
                  <CheckCircle2 className="size-4" />
                  Mark course complete
                </Button>
              </form>
            )}
            {!unique.length && (
              <p className="mt-4 text-sm text-muted-foreground">No outstanding assigned courses</p>
            )}
          </article>
        );
      })}
    </div>
  );
}
function Teachers({ data }: { data: Data }) {
  const save = useSave();
  return (
    <section>
      <h2 className="text-2xl font-semibold">Recruit</h2>
      <form
        className="my-5 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email"));
          save.mutate(() => supabase.rpc("add_center_teacher", { _email: email }));
        }}
      >
        <Input
          className="max-w-sm"
          name="email"
          type="email"
          required
          aria-label="Teacher email"
          placeholder="Teacher's account email"
        />
        <Button disabled={save.isPending}>Add teacher</Button>
      </form>
      <h2 className="mb-3 font-semibold">Your teaching staff</h2>
      <div className="space-y-3">
        {data.teachers.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="portal-avatar size-9 text-sm">
                {(data.profiles.find((p) => p.id === t.teacher_id)?.display_name ?? "T").slice(
                  0,
                  1,
                )}
              </span>
              <p className="font-medium">
                {data.profiles.find((p) => p.id === t.teacher_id)?.display_name ?? "Teacher"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={save.isPending}
              onClick={() =>
                save.mutate(() => supabase.rpc("remove_center_teacher", { _id: t.id }))
              }
            >
              Remove
            </Button>
          </div>
        ))}
      </div>
      {!data.teachers.length && <p className="portal-empty">No linked teaching staff yet.</p>}
    </section>
  );
}
function Branches({ data, userId }: { data: Data; userId: string }) {
  const save = useSave();
  return (
    <section>
      <h2 className="text-2xl font-semibold">Locations & branches</h2>
      <form
        className="my-5 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save.mutate(() =>
            supabase.from("center_branches").insert({
              center_id: userId,
              name: String(f.get("name")),
              address: String(f.get("address")),
            }),
          );
          e.currentTarget.reset();
        }}
      >
        <Input
          className="max-w-xs"
          aria-label="Branch name"
          name="name"
          required
          placeholder="Branch name"
        />
        <Input
          className="max-w-sm"
          aria-label="Branch address"
          name="address"
          required
          placeholder="Street address"
        />
        <Button disabled={save.isPending}>Add branch</Button>
      </form>
      <div className="space-y-3">
        {data.branches.map((b) => (
          <form
            key={b.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("center_branches")
                  .update({ name: String(f.get("name")), address: String(f.get("address")) })
                  .eq("id", b.id),
              );
            }}
          >
            <Input
              className="max-w-xs"
              aria-label={`Name of ${b.name}`}
              name="name"
              defaultValue={b.name}
              required
            />
            <Input
              className="max-w-sm"
              aria-label={`Address of ${b.name}`}
              name="address"
              defaultValue={b.address}
              required
            />
            <Button variant="outline" disabled={save.isPending}>
              Save branch
            </Button>
            <Button asChild type="button" size="sm" variant="secondary">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin className="size-4" />
                Map
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={save.isPending || data.listings.some((l) => l.branch_id === b.id)}
              onClick={() =>
                save.mutate(() => supabase.from("center_branches").delete().eq("id", b.id))
              }
            >
              Delete
            </Button>
          </form>
        ))}
      </div>
    </section>
  );
}
function UserManagement({ data }: { data: Data }) {
  const save = useSave();
  return (
    <div className="space-y-3">
      <AccountControls allowedIds={data.profiles.map((p) => p.id)} />
      {data.profiles.map((p) => (
        <article key={p.id} className="rounded-lg border border-border bg-card p-5">
          <form
            className="flex flex-wrap items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get("name"));
              save.mutate(() =>
                supabase.from("profiles").update({ display_name: name }).eq("id", p.id),
              );
            }}
          >
            <Input
              className="max-w-sm"
              aria-label={`Name for ${p.display_name}`}
              name="name"
              required
              defaultValue={p.display_name}
            />
            <span className="text-sm text-muted-foreground">{p.account_type}</span>
            <Button variant="outline" size="sm" disabled={save.isPending}>
              Save user
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap gap-5">
            {(["teacher", "center", "admin"] as const).map((role) => (
              <label key={role} className="flex items-center gap-2 text-sm capitalize">
                <input
                  type="checkbox"
                  checked={data.roles.some((r) => r.user_id === p.id && r.role === role)}
                  disabled={save.isPending}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    save.mutate(() =>
                      supabase.rpc("admin_set_role", {
                        _user_id: p.id,
                        _role: role,
                        _enabled: enabled,
                      }),
                    );
                  }}
                />
                {role}
              </label>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
function CourseManagement() {
  const { data } = useSuspenseQuery(ladderQuery);
  const save = useSave();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Test monthly prices are shared by level and modality. New course enrolments pay the current
        price; existing course prices stay locked for their whole run. Live prices and subscriptions
        are unchanged.
      </p>
      {data.courses.map((c) => (
        <article key={c.id} className="rounded-lg border border-border bg-card p-4">
          <form
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const values = {
                title: String(f.get("title")).trim(),
                summary: String(f.get("summary")).trim(),
                slug: String(f.get("slug")).trim(),
                artifact_name: String(f.get("artifact")).trim(),
                week_count: Number(f.get("weeks")),
                level_number: Number(f.get("level")),
                position: Number(f.get("position")),
              };
              save.mutate(() => supabase.from("courses").update(values).eq("id", c.id));
            }}
          >
            <p className="text-sm font-medium sm:col-span-2 lg:col-span-4">
              L{c.level_number} · {c.position} · {c.title}
            </p>
            <label className="text-sm">Course name
              <Input aria-label={`Title for ${c.title}`} name="title" required minLength={3} defaultValue={c.title} />
            </label>
            <label className="text-sm">Link name
              <Input aria-label={`Link name for ${c.title}`} name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={c.slug} />
            </label>
            <label className="text-sm">Level
              <select aria-label={`Level for ${c.title}`} name="level" defaultValue={c.level_number} className="h-9 w-full rounded-md border border-input bg-card px-2">
                {data.levels.map((lv) => (
                  <option key={lv.number} value={lv.number}>L{lv.number} · {lv.name}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">Order in level
              <Input aria-label={`Order for ${c.title}`} name="position" type="number" min={1} required defaultValue={c.position} />
            </label>
            <label className="text-sm sm:col-span-2">Summary
              <Input aria-label={`Summary for ${c.title}`} name="summary" defaultValue={c.summary} />
            </label>
            <label className="text-sm">Final project name
              <Input aria-label={`Final project for ${c.title}`} name="artifact" defaultValue={c.artifact_name} />
            </label>
            <label className="text-sm">Weeks
              <Input aria-label={`Weeks for ${c.title}`} name="weeks" type="number" min={1} max={52} required defaultValue={c.week_count} />
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button variant="outline" size="sm" disabled={save.isPending}>
                Save course
              </Button>
            </div>
          </form>
          <CoursePriceEditor level={c.level_number} courseName={c.title} />
        </article>
      ))}
    </div>
  );
}
