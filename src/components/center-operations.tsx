import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Download, ExternalLink, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  CENTER_DOCUMENTS,
  centerOperationsQuery,
  canSignAgreement,
  hoursFromSessions,
} from "@/lib/center-operations";
import { classroomQuery, attendanceSummary, openLearningFile } from "@/lib/classroom";
import { DRAFT_CENTER_AGREEMENT } from "@/lib/center-agreement";

const selectClass = "h-9 w-full rounded-md border border-input bg-card px-2 text-sm";
type Data = {
  listings: Tables<"listings">[];
  branches: Tables<"center_branches">[];
  teachers: Tables<"center_teachers">[];
  profiles: Tables<"profiles">[];
};
function useOperationsSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action: () => PromiseLike<{ error: { message: string } | null }>) => {
      const r = await action();
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["center-operations"] });
      qc.invalidateQueries({ queryKey: ["role-data"] });
      toast.success("Saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
export function CenterRooms({ userId, data }: { userId: string; data: Data }) {
  const { data: ops } = useSuspenseQuery(centerOperationsQuery(userId));
  const save = useOperationsSave();
  return (
    <section className="portal-workspace-section">
      <h2>Rooms & seat limits</h2>
      <form
        className="mb-5 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const branch = data.branches.find((b) => b.id === String(fd.get("branch")));
          if (!branch) return;
          save.mutate(() =>
            supabase
              .from("center_rooms")
              .insert({
                center_id: branch.center_id,
                branch_id: branch.id,
                name: String(fd.get("name")),
                capacity: Number(fd.get("capacity")),
              }),
          );
        }}
      >
        <div className="min-w-36 flex-1">
          <Label htmlFor="room-branch">Branch</Label>
          <select id="room-branch" name="branch" className={selectClass} required>
            {data.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="room-name">Room name</Label>
          <Input id="room-name" name="name" maxLength={100} required />
        </div>
        <div className="w-24">
          <Label htmlFor="room-seats">Seats</Label>
          <Input id="room-seats" name="capacity" type="number" min={1} max={500} required />
        </div>
        <Button disabled={save.isPending || !data.branches.length}>Add room</Button>
      </form>
      <div className="portal-list bg-card">
        {ops.rooms.map((room) => (
          <form
            key={room.id}
            className="portal-list-row flex-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("center_rooms")
                  .update({ name: String(fd.get("name")), capacity: Number(fd.get("seats")) })
                  .eq("id", room.id),
              );
            }}
          >
            <span className="text-sm">
              {data.branches.find((b) => b.id === room.branch_id)?.name}
            </span>
            <Input
              name="name"
              aria-label={`Name of ${room.name}`}
              defaultValue={room.name}
              className="min-w-24 flex-1"
              required
            />
            <Input
              name="seats"
              type="number"
              min={1}
              max={500}
              defaultValue={room.capacity}
              aria-label={`Seats in ${room.name}`}
              className="w-24"
              required
            />
            <Button size="sm" variant="outline" disabled={save.isPending}>
              Save room
            </Button>
          </form>
        ))}
        {!ops.rooms.length && (
          <p className="p-4 text-muted-foreground">Add a room after adding your branch.</p>
        )}
      </div>
      <h3 className="mb-3 mt-5 font-bold">Class assignments</h3>
      {data.listings.map((l) => (
        <form
          key={l.id}
          className="mb-4 border-b border-border pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const roomId = String(fd.get("room"));
            const room = ops.rooms.find((r) => r.id === roomId);
            save.mutate(() =>
              supabase
                .from("listings")
                .update({
                  room_id: roomId || null,
                  ...(room ? { branch_id: room.branch_id } : {}),
                  assigned_teacher_id: String(fd.get("teacher")) || null,
                  capacity: Number(fd.get("seats")) || null,
                })
                .eq("id", l.id),
            );
          }}
        >
          <h4 className="mb-2 font-bold">{l.title}</h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor={`room-${l.id}`}>Room</Label>
              <select
                id={`room-${l.id}`}
                name="room"
                className={selectClass}
                defaultValue={l.room_id ?? ""}
              >
                <option value="">No room / virtual</option>
                {ops.rooms
                  .filter((r) => r.center_id === l.provider_id)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} · {r.capacity} seats
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <Label htmlFor={`teacher-${l.id}`}>Endorsed teacher</Label>
              <select
                id={`teacher-${l.id}`}
                name="teacher"
                className={selectClass}
                defaultValue={l.assigned_teacher_id ?? ""}
              >
                <option value="">Provider teaches this class</option>
                {ops.eligible
                  .filter((t) => t.center_id === l.provider_id)
                  .map((t) => (
                    <option key={t.teacher_id} value={t.teacher_id}>
                      {t.display_name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <Label htmlFor={`seats-${l.id}`}>Class seats</Label>
              <Input
                id={`seats-${l.id}`}
                name="seats"
                type="number"
                min={1}
                max={500}
                defaultValue={l.capacity ?? ""}
              />
            </div>
          </div>
          <Button size="sm" variant="outline" className="mt-3" disabled={save.isPending}>
            Save assignment
          </Button>
        </form>
      ))}
    </section>
  );
}
export function CenterAdmissions({ userId, data }: { userId: string; data: Data }) {
  const { data: ops } = useSuspenseQuery(centerOperationsQuery(userId));
  const save = useOperationsSave();
  return (
    <section className="portal-workspace-section">
      <h2>Admissions & checks</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Record completed checks here. Screening and background checks are reviewed by your center,
        not automatically performed.
      </p>
      {data.teachers.map((t) => {
        const a = ops.admissions.find(
          (a) => a.center_id === t.center_id && a.teacher_id === t.teacher_id,
        );
        return (
          <form
            key={t.id}
            className="mb-5 border-b border-border pb-5"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("teacher_admissions")
                  .upsert(
                    {
                      center_id: t.center_id,
                      teacher_id: t.teacher_id,
                      screening: String(fd.get("screening")),
                      background_check: String(fd.get("background")),
                      approval: String(fd.get("approval")),
                      note: String(fd.get("note")),
                    },
                    { onConflict: "center_id,teacher_id" },
                  ),
              );
            }}
          >
            <h3 className="mb-3 font-bold">
              {data.profiles.find((p) => p.id === t.teacher_id)?.display_name ?? "Teacher"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                [
                  "screening",
                  "Document screening",
                  ["Pending", "Pass", "Needs information"],
                  a?.screening,
                ],
                [
                  "background",
                  "Background check",
                  ["Pending", "Clear", "Needs information"],
                  a?.background_check,
                ],
                ["approval", "Admission decision", ["Pending", "Approved", "On hold"], a?.approval],
              ].map(([key, label, options, value]) => (
                <div key={String(key)}>
                  <Label htmlFor={`${t.id}-${key}`}>{String(label)}</Label>
                  <select
                    id={`${t.id}-${key}`}
                    name={String(key)}
                    className={selectClass}
                    defaultValue={String(value ?? "Pending")}
                  >
                    {(options as string[]).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <Label htmlFor={`admission-${t.id}`}>Check reference / review note</Label>
            <Textarea
              id={`admission-${t.id}`}
              name="note"
              maxLength={2000}
              defaultValue={a?.note ?? ""}
              required
              className="mb-3"
            />
            <Button size="sm" disabled={save.isPending}>
              Save admission review
            </Button>
            {ops.eligible.some(
              (e) => e.center_id === t.center_id && e.teacher_id === t.teacher_id,
            ) && <span className="portal-pill ml-3">Endorsed & ready to schedule</span>}
          </form>
        );
      })}
      {!data.teachers.length && (
        <p className="text-muted-foreground">
          Add a linked teacher before recording admission checks.
        </p>
      )}
    </section>
  );
}
export function CenterDocuments({
  userId,
  admin = false,
  data,
}: {
  userId: string;
  admin?: boolean;
  data: Data;
}) {
  const { data: ops } = useSuspenseQuery(centerOperationsQuery(userId));
  const save = useOperationsSave();
  const qc = useQueryClient();
  const upload = useMutation({
    mutationFn: async (v: { kind: string; file: File }) => {
      if (
        v.file.size > 10 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(v.file.type)
      )
        throw new Error("Choose a PDF, JPG, PNG or WebP file up to 10 MB.");
      const path = `centers/${userId}/${crypto.randomUUID()}`;
      const r = await supabase.storage.from("learning-files").upload(path, v.file);
      if (r.error) throw r.error;
      const d = await supabase
        .from("center_documents")
        .upsert(
          { center_id: userId, kind: v.kind, path, review_status: "submitted", review_note: "" },
          { onConflict: "center_id,kind" },
        );
      if (d.error) throw d.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["center-operations"] });
      toast.success("Document submitted for review");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const agreement = ops.agreements.find((a) => a.center_id === userId);
  const docs = ops.documents.filter((d) => d.center_id === userId);
  return (
    <section className="portal-workspace-section">
      <h2>{admin ? "Center document screening" : "Submit official documents"}</h2>
      {!admin && (
        <div className="portal-list bg-card">
          {CENTER_DOCUMENTS.map((kind) => {
            const doc = docs.find((d) => d.kind === kind);
            return (
              <div className="portal-list-row flex-wrap" key={kind}>
                <FileText className="size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <b>{kind}</b>
                  <p className="text-xs capitalize text-muted-foreground">
                    {doc?.review_status.replaceAll("_", " ") ?? "Not submitted"}
                  </p>
                  {doc?.review_note && <p className="text-sm">{doc.review_note}</p>}
                </div>
                {doc && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      openLearningFile(doc.path).catch((e: Error) => toast.error(e.message))
                    }
                  >
                    View document
                  </Button>
                )}
                <Input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="max-w-60"
                  aria-label={`Upload ${kind}`}
                  disabled={upload.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) upload.mutate({ kind, file });
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
      {admin &&
        ops.documents.map((d) => (
          <form
            key={d.id}
            className="mb-4 border-b border-border pb-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("center_documents")
                  .update({
                    review_status: String(fd.get("status")),
                    review_note: String(fd.get("note")),
                  })
                  .eq("id", d.id),
              );
            }}
          >
            <h3 className="mb-2 font-bold">
              {data.profiles.find((p) => p.id === d.center_id)?.display_name} · {d.kind}
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openLearningFile(d.path).catch((e: Error) => toast.error(e.message))}
            >
              <ExternalLink className="size-4" />
              Open document
            </Button>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`doc-status-${d.id}`}>Review</Label>
                <select
                  id={`doc-status-${d.id}`}
                  name="status"
                  className={selectClass}
                  defaultValue={d.review_status}
                >
                  <option value="submitted">In review</option>
                  <option value="approved">Approved</option>
                  <option value="needs_information">Needs information</option>
                </select>
              </div>
              <div>
                <Label htmlFor={`doc-note-${d.id}`}>Review note</Label>
                <Input id={`doc-note-${d.id}`} name="note" defaultValue={d.review_note} />
              </div>
            </div>
            <Button size="sm" className="mt-3" disabled={save.isPending}>
              Save screening
            </Button>
          </form>
        ))}
      <h2 className="mt-6">Partner agreement</h2>
      {admin ? (
        <>
          <form
            className="max-w-3xl space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("center_agreements")
                  .upsert({
                    center_id: String(fd.get("center")),
                    agreement_text: String(fd.get("terms")),
                    version: String(fd.get("version")),
                    issued_by: userId,
                    issued_at: new Date().toISOString(),
                  }),
              );
            }}
          >
            <div>
              <Label htmlFor="agreement-center">Center</Label>
              <select id="agreement-center" name="center" className={selectClass} required>
                {data.profiles
                  .filter((p) => p.account_type === "center")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <Label htmlFor="agreement-version">Agreement version</Label>
              <Input id="agreement-version" name="version" required maxLength={80} defaultValue="Draft trial v1" />
            </div>
            <div>
              <Label htmlFor="agreement-terms">Draft trial agreement text</Label>
              <Textarea id="agreement-terms" name="terms" rows={8} minLength={50} required defaultValue={DRAFT_CENTER_AGREEMENT} />
              <p className="mt-1 text-xs text-muted-foreground">Draft placeholder — approved legal wording is required before production.</p>
            </div>
            <Button disabled={save.isPending}>Issue with QC auto-signature</Button>
          </form>
          {ops.agreements.map((a) => (
            <div className="mt-4 border-b border-border pb-4" key={a.center_id}>
              <b>
                {data.profiles.find((p) => p.id === a.center_id)?.display_name} · {a.version}
              </b>
              <p className="mt-1 text-sm">
                {a.signed_at
                  ? `Signed by ${a.signed_name} on ${new Date(a.signed_at).toLocaleDateString()}`
                  : `QC auto-signed ${a.qc_signed_at ? new Date(a.qc_signed_at).toLocaleDateString() : ""} · awaiting center counter-signature`}
              </p>
              <details className="mt-2">
                <summary className="cursor-pointer text-primary">Review agreement</summary>
                <p className="mt-2 whitespace-pre-line">{a.agreement_text}</p>
              </details>
            </div>
          ))}
        </>
      ) : agreement ? (
        <>
          <p className="text-sm text-muted-foreground">
            Version {agreement.version} · QC auto-signed{agreement.qc_signed_at ? ` ${new Date(agreement.qc_signed_at).toLocaleDateString()}` : ""} · draft trial wording
          </p>
          <p className="my-4 whitespace-pre-line">{agreement.agreement_text}</p>
          {agreement.signed_at ? (
            <p className="font-bold text-primary">
              <Check className="mr-2 inline size-4" />
              Counter-signed and active · {agreement.signed_name} ·{" "}
              {new Date(agreement.signed_at).toLocaleDateString()}
            </p>
          ) : (
            <form
              className="max-w-lg space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(() =>
                  supabase.rpc("sign_center_agreement", {
                    _name: String(new FormData(e.currentTarget).get("signature")),
                  }),
                );
              }}
            >
              <Label htmlFor="center-signature">Your full name</Label>
              <Input id="center-signature" name="signature" minLength={2} required />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" required />I am authorized to sign for this center and accept
                the agreement above.
              </label>
              <Button
                disabled={
                  save.isPending ||
                  !canSignAgreement(
                    docs.map((d) => d.review_status),
                    true,
                  )
                }
              >
                Sign & activate
              </Button>
              {!canSignAgreement(
                docs.map((d) => d.review_status),
                true,
              ) && (
                <p className="text-sm text-muted-foreground">
                  All four official documents must be approved before signing.
                </p>
              )}
            </form>
          )}
        </>
      ) : (
        <p className="text-muted-foreground">
          An approved partner agreement has not been issued yet. Your existing account access is
          unchanged.
        </p>
      )}
    </section>
  );
}
export function OperationalReports({ userId, data }: { userId: string; data: Data }) {
  const { data: classroom } = useSuspenseQuery(classroomQuery(userId));
  const sessions = classroom.sessions.filter(
    (s) => s.completed_at && data.listings.some((l) => l.id === s.listing_id),
  );
  const attendance = classroom.attendance.filter((a) =>
    sessions.some((s) => s.id === a.session_id),
  );
  const stats = attendanceSummary(attendance);
  function exportHours() {
    const lines = [
      ["Session date", "Class", "Teacher", "Minutes"],
      ...sessions.map((s) => [
        s.session_date,
        data.listings.find((l) => l.id === s.listing_id)?.title ?? "",
        data.profiles.find((p) => p.id === s.teacher_id)?.display_name ?? "Teacher",
        String(s.minutes),
      ]),
    ];
    const csv = lines
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "QC-completed-session-hours.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="portal-workspace-section">
      <h2>Attendance & teacher hours</h2>
      <div className="portal-kpis mb-4">
        <div className="portal-kpi">
          <strong>{sessions.length}</strong>
          <span>Completed sessions</span>
        </div>
        <div className="portal-kpi">
          <strong>{hoursFromSessions(sessions).toFixed(1)} h</strong>
          <span>Validated teaching hours</span>
        </div>
        <div className="portal-kpi">
          <strong>{stats.percent === null ? "—" : `${stats.percent}%`}</strong>
          <span>
            Attendance · {stats.attended} of {stats.total}
          </span>
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={exportHours} disabled={!sessions.length}>
        <Download className="size-4" />
        Export hours
      </Button>
      <div className="portal-table-wrap mt-4">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Teacher</th>
              <th>Sessions</th>
              <th>Hours</th>
            </tr>
          </thead>
          <tbody>
            {[...new Set(sessions.map((s) => s.teacher_id))].map((id) => {
              const rows = sessions.filter((s) => s.teacher_id === id);
              return (
                <tr key={id}>
                  <td>{data.profiles.find((p) => p.id === id)?.display_name ?? "Teacher"}</td>
                  <td>{rows.length}</td>
                  <td>{hoursFromSessions(rows).toFixed(1)}</td>
                </tr>
              );
            })}
            {!sessions.length && (
              <tr>
                <td colSpan={3}>Hours accrue from completed sessions, not manual timesheets.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const auditQuery = (userId: string) =>
  queryOptions({
    queryKey: ["operational-audit", userId],
    queryFn: async () => {
      const r = await supabase
        .from("operational_audit")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
export function OperationalAudit({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(auditQuery(userId));
  return (
    <section className="portal-workspace-section">
      <h2>Operational audit trail</h2>
      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Action</th>
              <th>Record</th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.created_at).toLocaleString()}</td>
                <td>{a.action}</td>
                <td className="break-all text-xs">{a.target_id ?? "—"}</td>
              </tr>
            ))}
            {!data.length && (
              <tr>
                <td colSpan={3}>No recorded operational actions yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
