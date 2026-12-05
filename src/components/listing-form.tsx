import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ladderQuery } from "@/lib/program";
import { storedCourseTier, monthlyPrice } from "@/lib/pricing";
import { programPricesQuery } from "@/lib/course-catalogue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, FORMATS, PRICE_UNITS, type Listing } from "@/lib/marketplace";
import type { TablesInsert } from "@/integrations/supabase/types";

export type ListingInput = Omit<TablesInsert<"listings">, "provider_id">;

const selectCls = "flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm";

export function ListingForm({ initial, submitting, onSubmit, submitLabel }: {
  initial?: Listing; submitting: boolean; submitLabel: string; onSubmit: (v: ListingInput) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const { data: ladder } = useQuery(ladderQuery);
  const { data: prices } = useQuery(programPricesQuery);
  const [courseId, setCourseId] = useState(initial?.course_id ?? "");
  const [format, setFormat] = useState(initial?.format ?? "in_person");
  const selectedCourse = ladder?.courses.find((c) => c.id === courseId);
  const tier = selectedCourse ? storedCourseTier(prices ?? [], selectedCourse.level_number, format) : null;

  function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const s = (k: string) => String(fd.get(k) ?? "").trim();
    const n = (k: string) => (s(k) === "" ? null : Number(s(k)));
    const title = s("title");
    if (title.length < 3) return setError("Title must be at least 3 characters.");
    const ageMin = n("age_min"), ageMax = n("age_max");
    if (ageMin != null && ageMax != null && ageMin > ageMax) return setError("Minimum age can't be above maximum age.");
    const start = s("start_date") || null, end = s("end_date") || null;
    if (start && end && end < start) return setError("End date can't be before start date.");
    const price = s("price");
    setError(null);
    onSubmit({
      title,
      course_id: s("course_id") || null,
      description: s("description"),
      category: s("category"),
      format: s("format"),
      location: s("location") || null,
      age_min: ageMin,
      age_max: ageMax,
      price_cents: tier ? tier.monthlyCents : price === "" ? null : Math.round(Number(price) * 100),
      price_unit: tier ? "month" : s("price_unit"),
      start_date: start,
      end_date: end,
      schedule: s("schedule") || null,
      capacity: n("capacity"),
      status: s("status"),
    });
  }

  return (
    <form onSubmit={handle} className="space-y-5">
      <div className="space-y-2"><Label htmlFor="course_id">Program course</Label>
        <select id="course_id" name="course_id" className={selectCls} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">Not part of the ladder</option>
          {ladder?.levels.map((lv) => (
            <optgroup key={lv.number} label={`Level ${lv.number} · ${lv.name}`}>
              {ladder.courses.filter((c) => c.level_number === lv.number).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </optgroup>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">Sessions tied to a course appear under its level on the Browse page.</p></div>
      <div className="space-y-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" required defaultValue={initial?.title} placeholder="Summer Robotics Camp" /></div>
      <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={5} defaultValue={initial?.description} placeholder="What will kids learn and do?" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="category">Category</Label>
          <select id="category" name="category" className={selectCls} defaultValue={initial?.category ?? "stem"}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="format">Format</Label>
          <select id="format" name="format" className={selectCls} value={format} onChange={(e) => setFormat(e.target.value)}>{FORMATS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="age_min">Minimum age</Label><Input id="age_min" name="age_min" type="number" min={0} max={99} defaultValue={initial?.age_min ?? ""} /></div>
        <div className="space-y-2"><Label htmlFor="age_max">Maximum age</Label><Input id="age_max" name="age_max" type="number" min={0} max={99} defaultValue={initial?.age_max ?? ""} /></div>
        <div className="space-y-2"><Label htmlFor="start_date">Start date</Label><Input id="start_date" name="start_date" type="date" defaultValue={initial?.start_date ?? ""} /></div>
        <div className="space-y-2"><Label htmlFor="end_date">End date</Label><Input id="end_date" name="end_date" type="date" defaultValue={initial?.end_date ?? ""} /></div>
        <div className="space-y-2"><Label htmlFor="price">Price (USD, blank = contact)</Label>{tier ? <p className="py-2 text-sm font-semibold text-primary">{monthlyPrice(tier.monthlyCents, tier.months)}</p> : <Input id="price" name="price" type="number" min={0} step="0.01" defaultValue={initial?.price_cents != null ? initial.price_cents / 100 : ""} />}</div>
        <div className="space-y-2"><Label htmlFor="price_unit">Price is</Label>
          <select id="price_unit" name="price_unit" className={selectCls} disabled={!!tier} defaultValue={initial?.price_unit ?? "total"}>{PRICE_UNITS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="location">Location</Label><Input id="location" name="location" defaultValue={initial?.location ?? ""} placeholder="Austin, TX or Zoom" /></div>
        <div className="space-y-2"><Label htmlFor="capacity">Spots available</Label><Input id="capacity" name="capacity" type="number" min={1} defaultValue={initial?.capacity ?? ""} /></div>
      </div>
      <div className="space-y-2"><Label htmlFor="schedule">Schedule</Label><Input id="schedule" name="schedule" defaultValue={initial?.schedule ?? ""} placeholder="Mon–Fri, 9am–3pm" /></div>
      <div className="space-y-2"><Label htmlFor="status">Visibility</Label>
        <select id="status" name="status" className={selectCls} defaultValue={initial?.status ?? "published"}>
          <option value="published">Published — families can find it</option>
          <option value="draft">Draft — only you can see it</option>
          <option value="archived">Archived — closed</option>
        </select></div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={submitting}>{submitting ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
