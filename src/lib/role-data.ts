import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
export type Student = Tables<"student_records">;
export type Role = "teacher" | "center" | "admin";
export const studentsQuery = (userId: string, parent = false) =>
  queryOptions({
    queryKey: ["students", userId, parent],
    queryFn: async () => {
      let q = supabase.from("student_records").select("*").order("created_at").limit(100);
      q = parent ? q.eq("parent_id", userId) : q.eq("user_id", userId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
export const studentJourneyQuery = (id: string) =>
  queryOptions({
    queryKey: ["student-journey", id],
    queryFn: async () => {
      const [s, c, evidence] = await Promise.all([
        supabase.from("student_records").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("student_course_completions")
          .select("course_id")
          .eq("student_record_id", id)
          .limit(15),
        supabase
          .from("worksheet_reviews")
          .select(
            "claim_proof,checkable_claim,evidence,reviewed_at,lesson:learning_lessons(course_id,worksheet_label)",
          )
          .eq("student_record_id", id)
          .order("reviewed_at")
          .limit(180),
      ]);
      if (s.error) throw s.error;
      if (c.error) throw c.error;
      if (evidence.error) throw evidence.error;
      return {
        student: s.data,
        completed: (c.data ?? []).map((x) => x.course_id),
        evidence: evidence.data ?? [],
      };
    },
  });
export const roleDataQuery = (userId: string, role: Role) =>
  queryOptions({
    queryKey: ["role-data", userId, role],
    queryFn: async () => {
      const r = await supabase.from("user_roles").select("*").eq("user_id", userId);
      if (r.error) throw r.error;
      const allowed = (r.data ?? []).some((x) => x.role === role || x.role === "admin");
      if (!allowed) return null;
      let l = supabase
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      let b = supabase
        .from("booking_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (role !== "admin") {
        l =
          role === "teacher"
            ? l.or(`provider_id.eq.${userId},assigned_teacher_id.eq.${userId}`)
            : l.eq("provider_id", userId);
        b = b.eq("provider_id", userId);
      }
      const [
        listings,
        requests,
        students,
        completions,
        enrollments,
        branches,
        teachers,
        profiles,
        roles,
      ] = await Promise.all([
        l,
        b,
        supabase.from("student_records").select("*").order("name").limit(100),
        supabase
          .from("student_course_completions")
          .select("*")
          .order("completed_at", { ascending: false })
          .limit(1500),
        supabase
          .from("enrollments")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(300),
        supabase.from("center_branches").select("*").order("created_at").limit(100),
        supabase.from("center_teachers").select("*").order("created_at").limit(100),
        supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("user_roles").select("*").order("user_id").limit(300),
      ]);
      for (const q of [
        listings,
        requests,
        students,
        completions,
        enrollments,
        branches,
        teachers,
        profiles,
        roles,
      ])
        if (q.error) throw q.error;
      return {
        listings: listings.data ?? [],
        requests: requests.data ?? [],
        students: students.data ?? [],
        completions: completions.data ?? [],
        enrollments: enrollments.data ?? [],
        branches: branches.data ?? [],
        teachers: teachers.data ?? [],
        profiles: profiles.data ?? [],
        roles: roles.data ?? [],
      };
    },
  });
