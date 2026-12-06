import { Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, Users, ArrowRight, CalendarDays, MapPin, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Requests, Roster } from "@/components/role-dashboard";
import { roleDataQuery } from "@/lib/role-data";
import { supabase } from "@/integrations/supabase/client";
import { ClassroomWorkflows, MeetingLink } from "@/components/classroom-workflows";
import { ClassNoticeComposer } from "@/components/support-conversations";
import { CourseWeekContent } from "@/components/course-week-content";
import { DeliveryLinks } from "@/components/delivery-links";

export const teacherClassLessonsQuery = (userId: string, id: string) =>
  queryOptions({
    queryKey: ["teacher-class-lessons", userId, id],
    queryFn: async ({ client }) => {
      const data = await client.ensureQueryData(roleDataQuery(userId, "teacher"));
      const listing = data?.listings.find((l) => l.id === id);
      if (!listing?.course_id) return [];
      const result = await supabase
        .from("learning_lessons")
        .select("*")
        .eq("course_id", listing.course_id)
        .order("week_number");
      if (result.error) throw result.error;
      return result.data ?? [];
    },
  });

export function TeacherClasses({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(roleDataQuery(userId, "teacher"));
  if (!data) return <TeacherClassUnavailable />;
  return (
    <div className="portal-page">
      <div className="portal-heading">
        <h1>My Classes</h1>
        <p>Course → Class → Students.</p>
      </div>
      <div className="portal-list bg-card">
        {data.listings.map((l) => (
          <div className="portal-list-row" key={l.id}>
            <BookOpen className="size-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <b>{l.title}</b>
              <p className="text-xs text-muted-foreground">
                {data.enrollments.filter((e) => e.listing_id === l.id).length} students · {l.format}{" "}
                · {l.location || "Location to be confirmed"}
              </p>
              <p className="text-xs text-muted-foreground">
                {l.schedule || "Schedule to be confirmed"}
              </p>
            </div>
            <span className="portal-pill capitalize">{l.status}</span>
            <Button asChild size="sm">
              <Link to="/teacher/classes/$id" params={{ id: l.id }}>
                Open <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        ))}
        {!data.listings.length && (
          <p className="p-5 text-muted-foreground">No assigned classes yet.</p>
        )}
      </div>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link to="/manage/new">
          <Pencil className="size-4" />
          New listing
        </Link>
      </Button>
    </div>
  );
}

export function TeacherClassPage({ userId, id }: { userId: string; id: string }) {
  const { data } = useSuspenseQuery(roleDataQuery(userId, "teacher"));
  const { data: lessons } = useSuspenseQuery(teacherClassLessonsQuery(userId, id));
  const listing = data?.listings.find((l) => l.id === id);
  if (!data || !listing) return <TeacherClassUnavailable />;
  const enrollments = data.enrollments.filter((e) => e.listing_id === id);
  const studentIds = new Set(enrollments.map((e) => e.student_record_id));
  const scoped = {
    ...data,
    listings: [listing],
    enrollments,
    students: data.students.filter((s) => studentIds.has(s.id)),
    requests: data.requests.filter((r) => r.listing_id === id),
  };
  const pending = scoped.requests.filter((r) => r.status === "pending").length;
  return (
    <div className="portal-page teacher-class-page">
      <Button asChild variant="ghost" size="sm" className="mb-3">
        <Link to="/teacher/classes">All classes</Link>
      </Button>
      <div className="portal-heading">
        <h1>{listing.title}</h1>
        <p>
          {enrollments.length} students · {listing.format} ·{" "}
          {listing.location || "Location to be confirmed"}
        </p>
      </div>
      <Tabs defaultValue="live" className="teacher-class-tabs">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
          <TabsTrigger value="live">
            <Users className="size-4" />
            Live class
          </TabsTrigger>
          <TabsTrigger value="guide">
            <BookOpen className="size-4" />
            Guide & materials
          </TabsTrigger>
          <TabsTrigger value="requests">
            Booking requests{pending > 0 ? ` (${pending})` : ""}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="live">
          <section className="portal-nudge">
            <p className="portal-eyebrow mb-2">Live session</p>
            <h2 className="font-bold">{listing.title}</h2>
            <div className="portal-meta mt-3">
              <span className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                {listing.schedule || "Schedule to be confirmed"}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="size-4" />
                {listing.format} · {listing.location || "Location to be confirmed"}
              </span>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/manage/$id" params={{ id }}>
                Edit class details
              </Link>
            </Button>
          </section>
          <section className="mt-5">
            {listing.format === "online" && <MeetingLink userId={userId} listingId={id} editable />}
            <ClassroomWorkflows
              userId={userId}
              listingId={id}
              lessons={lessons}
              students={scoped.students}
            />
            <ClassNoticeComposer userId={userId} listings={[listing]} />
            <p className="portal-eyebrow mb-3">Roster — open a student's page</p>
            <Roster data={scoped} admin={false} />
          </section>
        </TabsContent>
        <TabsContent value="guide">
          <h2 className="mb-3 text-base font-bold">Teacher guide</h2>
          {lessons.map((lesson) => (
            <section className="mb-6 border-b border-border pb-5" key={lesson.id}>
              <p className="portal-eyebrow">Week {lesson.week_number}</p>
              <h3 className="my-2 text-base font-bold">{lesson.title}</h3>
              <div className="portal-question">
                <b>Big question:</b> {lesson.big_question}
              </div>
              <DeliveryLinks lessonId={lesson.id} />
              {lesson.full_content ? (
                <CourseWeekContent content={lesson.full_content} teacher />
              ) : (
                <div className="portal-mini-lesson">
                  <h4 className="mb-2 font-bold">The concept, explained</h4>
                  <p className="whitespace-pre-line">{lesson.concept}</p>
                </div>
              )}
              <p className="mt-3 text-sm">
                <b>Worksheet:</b> {lesson.worksheet_label}
              </p>
            </section>
          ))}
          {!lessons.length && (
            <p className="mb-5 text-muted-foreground">
              Weekly teaching materials haven't been added for this course yet.
            </p>
          )}
          <section className="border-t border-border pt-4">
            <h2 className="mb-2 text-base font-bold">Course overview</h2>
            <p className="whitespace-pre-line">{listing.description}</p>
          </section>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/teacher/certification">Open certification</Link>
          </Button>
        </TabsContent>
        <TabsContent value="requests">
          <h2 className="mb-3 text-base font-bold">Booking requests — {listing.title}</h2>
          <Requests data={scoped} admin={false} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TeacherClassUnavailable() {
  return (
    <div className="portal-page">
      <h1 className="text-xl font-bold">Class unavailable</h1>
      <p className="my-3">This class isn't assigned to your teacher account.</p>
      <Button asChild variant="outline">
        <Link to="/teacher/classes">Return to my classes</Link>
      </Button>
    </div>
  );
}
