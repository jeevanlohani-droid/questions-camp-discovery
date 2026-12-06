import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
export function TeacherCertificationReview() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["teacher-certification-review"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("teacher_onboarding")
        .select(
          "user_id,qualification,experience,id_document,qualification_document,certification_requested_at,review_status,review_note,profile:profiles(display_name)",
        )
        .not("certification_requested_at", "is", null);
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async ({ id, status, note }: { id: string; status: string; note: string }) => {
      const { error } = await supabase
        .from("teacher_onboarding")
        .update({ review_status: status, review_note: note, reviewed_at: new Date().toISOString() })
        .eq("user_id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["teacher-certification-review"] });
      await qc.invalidateQueries({ queryKey: ["teacher-training"] });
      toast.success("Certification review saved.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  async function read(path: string) {
    const { data, error } = await supabase.storage.from("teacher-onboarding").download(path);
    if (error) {
      toast.error(error.message);
      return;
    }
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = path.split("/").at(-1) ?? "document";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Teacher certification reviews</h2>
      {query.isPending && <p>Loading reviews…</p>}
      {query.error && <p role="alert">Could not load certification requests.</p>}
      {query.data?.length === 0 && <p>No certification requests yet.</p>}
      {query.data?.map((r) => (
        <form
          key={r.user_id}
          className="rounded-lg border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            save.mutate({
              id: r.user_id,
              status: String(form.get("status")),
              note: String(form.get("note") ?? ""),
            });
          }}
        >
          <h3 className="font-semibold">{r.profile?.display_name ?? "Teacher"}</h3>
          <p className="my-2">
            {r.qualification} · {r.review_status.replaceAll("_", " ")}
          </p>
          <p className="mb-3 text-sm">{r.experience}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {r.id_document && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void read(r.id_document ?? "")}
              >
                Download ID document
              </Button>
            )}
            {r.qualification_document && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void read(r.qualification_document ?? "")}
              >
                Download qualification document
              </Button>
            )}
          </div>
          <Input
            name="note"
            aria-label={`Review note for ${r.profile?.display_name}`}
            defaultValue={r.review_note}
            placeholder="Review note for teacher"
          />
          <div className="mt-3 flex gap-3">
            <select
              name="status"
              aria-label="Certification decision"
              className="rounded-md border border-input bg-card px-3"
              defaultValue={r.review_status}
            >
              <option value="pending">Pending</option>
              <option value="changes_requested">Changes requested</option>
              <option value="approved">Approve endorsement</option>
            </select>
            <Button disabled={save.isPending}>Save review</Button>
          </div>
        </form>
      ))}
    </div>
  );
}
