import { Link, useRouterState } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Home, Users, School, GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { teacherTrainingQuery } from "@/lib/teacher-training";

export function TeacherShell({ userId, children }: { userId: string; children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data } = useSuspenseQuery(teacherTrainingQuery(userId));
  const firstClass = data?.role.listings[0];
  return (
    <div className="student-shell teacher-shell">
      <aside className="student-rail" aria-label="Teacher navigation">
        <p className="portal-eyebrow px-3 py-2">Teacher</p>
        <nav>
          <Button
            asChild
            variant="ghost"
            className={`student-nav ${path === "/teacher" || path === "/teacher/" ? "is-current" : ""}`}
          >
            <Link
              to="/teacher"
              aria-current={path.replace(/\/$/, "") === "/teacher" ? "page" : undefined}
            >
              <Home className="size-4 shrink-0" />
              My teacher page
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`student-nav ${path === "/teacher/classes" ? "is-current" : ""}`}
          >
            <Link
              to="/teacher/classes"
              aria-current={path === "/teacher/classes" ? "page" : undefined}
            >
              <Users className="size-4 shrink-0" />
              My classes
            </Link>
          </Button>
          {firstClass ? (
            <Button
              asChild
              variant="ghost"
              className={`student-nav ${path.startsWith("/teacher/classes/") ? "is-current" : ""}`}
            >
              <Link
                to="/teacher/classes/$id"
                params={{ id: firstClass.id }}
                aria-current={path.startsWith("/teacher/classes/") ? "page" : undefined}
              >
                <School className="size-4 shrink-0" />
                Class page
              </Link>
            </Button>
          ) : null}
          <Button
            asChild
            variant="ghost"
            className={`student-nav ${path === "/teacher/certification" ? "is-current" : ""}`}
          >
            <Link
              to="/teacher/certification"
              aria-current={path === "/teacher/certification" ? "page" : undefined}
            >
              <GraduationCap className="size-4 shrink-0" />
              Certification
            </Link>
          </Button>
        </nav>
      </aside>
      <div className="student-content min-w-0">{children}</div>
    </div>
  );
}
