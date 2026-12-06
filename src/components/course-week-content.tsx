import { displayCourseText, readCourseWeek } from "@/lib/course-content";

function Text({ value }: { value: string }) {
  return <p className="whitespace-pre-line break-words text-sm leading-relaxed">{displayCourseText(value)}</p>;
}
function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return <section className="my-4"><h4 className="mb-2 font-bold">{title}</h4><ul className="list-disc space-y-2 pl-5">{items.map((value, index) => <li key={index}><Text value={value} /></li>)}</ul></section>;
}
export function CourseWeekContent({ content, teacher = false }: { content: unknown; teacher?: boolean }) {
  const week = readCourseWeek(content);
  if (!week) return null;
  return <div className="min-w-0" data-course-week={week.week_no}>
    <p className="portal-eyebrow mb-3">{week.type} · {week.level_band} · {week.lead_competency}</p>
    <Text value={week.about} />
    <List title="Learning outcomes" items={week.outcomes} />
    {week.build_bit && <section className="my-4"><h4 className="mb-2 font-bold">Build bit</h4><Text value={week.build_bit} /></section>}
    <section className="my-4"><h4 className="mb-2 font-bold">This week's project</h4><Text value={week.artifact} /></section>
    <List title="Before class" items={week.prework} />
    {teacher && <><List title="Setup" items={week.setup} /><section className="my-4"><h4 className="mb-2 font-bold">Seeds for the course</h4><Text value={week.seeds} /></section></>}
    <section className="my-5"><h3 className="mb-3 text-base font-bold">This week's activities</h3>
      {week.activities.map((activity, index) => <details className="border-b border-border py-4" key={index}>
        <summary className="cursor-pointer font-bold text-primary">{displayCourseText(activity.title)}</summary>
        <div className="mt-3 min-w-0"><Text value={activity.purpose} />
          <List title="Mini-lesson" items={activity.teach} />
          {activity.launch && <section className="my-4"><h4 className="mb-2 font-bold">Launch</h4><Text value={activity.launch} /></section>}
          <List title="Say" items={activity.say} /><List title="Steps" items={activity.steps} />
          {[["Look for", activity.lookfors], ["Debrief", activity.debrief], ["Stretch", activity.stretch], ...(teacher ? [["Pitfall", activity.pitfall]] : [])].map(([title, value]) => value && <section className="my-4" key={title}><h4 className="mb-2 font-bold">{title}</h4><Text value={value} /></section>)}
          <List title="Resources" items={activity.links.map((link) => link.filter(Boolean).join(" "))} />
        </div>
      </details>)}
    </section>
    <section className="my-5"><h3 className="mb-3 font-bold">Materials</h3><ul className="space-y-3">{week.materials.map((material, index) => <li key={index}><b className="text-sm">{material.name}</b><Text value={material.desc} />{material.role && <Text value={material.role} />}{material.path && <p className="break-all text-xs text-muted-foreground">{material.path}</p>}</li>)}</ul></section>
    <section className="my-5"><h3 className="mb-3 font-bold">Session flow</h3><ol className="space-y-3">{week.flow.map((item, index) => <li key={index} className="border-l-2 border-border pl-3"><p className="text-sm font-bold">{item.time} · {displayCourseText(item.title)}</p><p className="text-xs text-muted-foreground">{item.mode} · {item.note}</p></li>)}</ol></section>
    <section className="my-5"><h3 className="mb-2 font-bold">60-minute variant</h3><Text value={week.sixty_min_variant} /></section>
  </div>;
}