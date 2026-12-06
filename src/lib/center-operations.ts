import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
export const CENTER_DOCUMENTS = [
  "Business registration",
  "Tax / PAN",
  "Director ID",
  "Child-safety / insurance",
] as const;
export function canSignAgreement(statuses: string[], issued: boolean) {
  return issued && statuses.length === 4 && statuses.every((s) => s === "approved");
}
export function canScheduleTeacher(v: {
  screening: string;
  background_check: string;
  approval: string;
  endorsed: boolean;
}) {
  return (
    v.endorsed &&
    v.screening === "Pass" &&
    v.background_check === "Clear" &&
    v.approval === "Approved"
  );
}
export const centerOperationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["center-operations", userId],
    queryFn: async () => {
      const [rooms, documents, admissions, agreements, eligible] = await Promise.all([
        supabase.from("center_rooms").select("*").order("name").limit(200),
        supabase
          .from("center_documents")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500),
        supabase.from("teacher_admissions").select("*").order("id").limit(500),
        supabase
          .from("center_agreements")
          .select("*")
          .order("issued_at", { ascending: false })
          .limit(100),
        supabase.rpc("eligible_center_teachers"),
      ]);
      for (const q of [rooms, documents, admissions, agreements, eligible])
        if (q.error) throw q.error;
      return {
        rooms: rooms.data ?? [],
        documents: documents.data ?? [],
        admissions: admissions.data ?? [],
        agreements: agreements.data ?? [],
        eligible: eligible.data ?? [],
      };
    },
  });
export function hoursFromSessions(rows: { completed_at: string | null; minutes: number }[]) {
  return rows
    .filter((r) => r.completed_at !== null)
    .reduce((hours, r) => hours + r.minutes / 60, 0);
}
