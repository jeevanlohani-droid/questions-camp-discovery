import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import training from "@/content/teacher-training.json";
import { roleDataQuery } from "./role-data";

export const trainingStages = training.stages;
export type TrainingStage = (typeof trainingStages)[number];
export type TrainingModule = TrainingStage["modules"][number];
export const qualifications = [
  "Bachelor's degree",
  "Postgraduate diploma",
  "Master's degree",
  "Doctorate (PhD/EdD)",
];
export function eligibleQualification(value: string) {
  return qualifications.includes(value);
}
export function quizScore(answers: number[], key: number[]) {
  if (
    answers.length !== key.length ||
    answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3) ||
    !key.length
  )
    return null;
  return Math.round((answers.filter((a, i) => a === key[i]).length / key.length) * 100);
}
export function stageAvailable(index: number, passed: string[]) {
  return trainingStages.slice(0, index).every((s) => s.modules.every((m) => passed.includes(m.id)));
}
export function moduleNotes(module: TrainingModule, assignedCourse?: string) {
  const structure =
    assignedCourse === "Evidence Expedition"
      ? training.courseStructure["Evidence Expedition"]
      : null;
  if (structure && module.id === "m2") return structure.p1;
  if (structure && module.id === "m3") return structure.p2;
  return module.content;
}
export function explainerFrames(id: string): string[][] {
  const frames: Record<string, string[][]> = training.frames;
  return frames[id] ?? [];
}
export function plainText(value: string) {
  return value.replace(/<[^>]*>/g, "").replaceAll("&amp;", "&");
}
export const teacherTrainingQuery = (userId: string) =>
  queryOptions({
    queryKey: ["teacher-training", userId],
    queryFn: async ({ client }) => {
      const role = await client.ensureQueryData(roleDataQuery(userId, "teacher"));
      if (!role) return null;
      const [onboarding, progress] = await Promise.all([
        supabase.from("teacher_onboarding").select("*").eq("user_id", userId).maybeSingle(),
        supabase.from("teacher_training_progress").select("*").eq("user_id", userId),
      ]);
      if (onboarding.error) throw onboarding.error;
      if (progress.error) throw progress.error;
      return { role, onboarding: onboarding.data, progress: progress.data ?? [] };
    },
  });
export async function downloadTrainingCertificate(
  name: string,
  title: string,
  completedAt: string,
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth(),
    h = doc.internal.pageSize.getHeight();
  const css = getComputedStyle(document.documentElement);
  const color = (token: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [0, 0, 0];
    ctx.fillStyle = css.getPropertyValue(token).trim();
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
  };
  const green = color("--primary"),
    gold = color("--accent");
  doc.setDrawColor(green[0] ?? 0, green[1] ?? 0, green[2] ?? 0);
  doc.setLineWidth(3);
  doc.rect(24, 24, w - 48, h - 48);
  doc.setDrawColor(gold[0] ?? 0, gold[1] ?? 0, gold[2] ?? 0);
  doc.setLineWidth(1);
  doc.rect(38, 38, w - 76, h - 76);
  doc.setTextColor(green[0] ?? 0, green[1] ?? 0, green[2] ?? 0);
  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.text("Questions Camp", w / 2, 90, { align: "center" });
  doc.setFontSize(34);
  doc.text("Certificate of Completion", w / 2, 180, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.text("This certifies that", w / 2, 230, { align: "center" });
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.text(name, w / 2, 280, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.text("has successfully completed", w / 2, 320, { align: "center" });
  doc.setFontSize(20);
  doc.text(plainText(title), w / 2, 360, { align: "center", maxWidth: w - 100 });
  doc.setFontSize(12);
  doc.text("QC Virtual Facilitator Certification Pathway", w / 2, 405, { align: "center" });
  doc.text("Training completion only; teaching endorsement requires QC review.", w / 2, 430, {
    align: "center",
  });
  doc.text(new Date(completedAt).toLocaleDateString("en-GB"), 110, h - 80);
  doc.text("Questions Camp (FlourishEd LLC)", w - 110, h - 80, { align: "right" });
  doc.save(`QC-training-${title.replace(/[^a-z0-9]/gi, "-")}.pdf`);
}
