import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Home,
  Map,
  BookOpen,
  CalendarDays,
  NotebookPen,
  ClipboardList,
  Compass,
} from "lucide-react";
import type { ReactNode } from "react";
import { authUserQuery, myProfileQuery } from "@/lib/marketplace";
import { Button } from "@/components/ui/button";

const entries = [
  { to: "/student", label: "Home", icon: Home },
  { to: "/journey", label: "My Journey", icon: Map },
  { to: "/student/courses", label: "My Courses", icon: BookOpen },
  { to: "/student/week", label: "This Week", icon: CalendarDays },
  { to: "/student/worksheet", label: "Worksheet 2.1", icon: ClipboardList },
  { to: "/student/journal", label: "Journal", icon: NotebookPen },
  { to: "/student/profile", label: "Curiosity Profile", icon: Compass },
] as const;

export function StudentShell({
  children,
  force = false,
}: {
  children: ReactNode;
  force?: boolean;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: user } = useQuery(authUserQuery);
  const { data: profile } = useQuery(myProfileQuery(user?.id));
  const active =
    path.startsWith("/student") ||
    path === "/journey" ||
    (profile?.preview_role === "student" && path.startsWith("/compass"));
  if ((!active && !force) || !user) return <>{children}</>;
  return (
    <div className="student-shell">
      <aside className="student-rail" aria-label="Student navigation">
        <p className="portal-eyebrow px-3 py-2">Student</p>
        <nav>
          {entries.map((entry) => (
            <Button
              asChild
              variant="ghost"
              key={entry.to}
              className={`student-nav ${path === entry.to || (entry.to === "/student/profile" && path.startsWith("/compass")) ? "is-current" : ""}`}
            >
              <Link
                to={entry.to}
                aria-current={
                  path === entry.to ||
                  (entry.to === "/student/profile" && path.startsWith("/compass"))
                    ? "page"
                    : undefined
                }
              >
                <entry.icon aria-hidden className="size-4 shrink-0" />
                {entry.label}
              </Link>
            </Button>
          ))}
        </nav>
      </aside>
      <div className="student-content min-w-0">{children}</div>
    </div>
  );
}
