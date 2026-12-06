import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Home,
  Users,
  School,
  Building2,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Settings,
  Compass,
  MapPin,
  CircleHelp,
  Zap,
  HeartHandshake,
  CalendarDays,
  CreditCard,
  Mail,
  FileText,
  BarChart3,
  ShieldCheck,
  Workflow,
  Flag,
} from "lucide-react";
import type { ReactNode } from "react";
import { authUserQuery, myProfileQuery } from "@/lib/marketplace";
import { centerSections, adminSections, sectionLabels } from "@/lib/portal-navigation";
import { StudentShell } from "@/components/student-shell";
import { TeacherShell } from "@/components/teacher-shell";
import { Button } from "@/components/ui/button";

const icons = {
  teachers: GraduationCap,
  listings: School,
  students: Users,
  branches: MapPin,
  requests: ClipboardList,
  users: Settings,
  courses: BookOpen,
  certifications: GraduationCap,
  centers: Building2,
  onboarding: Flag,
  approvals: ShieldCheck,
  schedule: CalendarDays,
  billing: CreditCard,
  messages: Mail,
  documents: FileText,
  reports: BarChart3,
  settings: Settings,
  automations: Workflow,
  email: Mail,
  compliance: ShieldCheck,
};

export function PortalShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: user } = useQuery(authUserQuery);
  const { data: profile } = useQuery(myProfileQuery(user?.id));
  const publicPage = path === "/" || path === "/auth" || path === "/reset-password";
  if (!user || publicPage) return <>{children}</>;
  const role = path.startsWith("/teacher")
    ? "teacher"
    : path.startsWith("/student") || path === "/journey"
      ? "student"
      : path.startsWith("/views/admin")
        ? "admin"
        : path.startsWith("/views/center")
          ? "center"
          : path === "/dashboard" || path.startsWith("/parent")
            ? "parent"
            : (profile?.preview_role ?? "parent");
  if (role === "student") return <StudentShell force>{children}</StudentShell>;
  if (role === "teacher") return <TeacherShell userId={user.id}>{children}</TeacherShell>;
  const workspace = role === "admin" || role === "center" ? role : null;
  return (
    <div className="student-shell portal-shell">
      <aside
        className="student-rail"
        aria-label={`${workspace === "admin" ? "Admin" : workspace === "center" ? "Center" : "Parent"} navigation`}
      >
        <p className="portal-eyebrow px-3 py-2">
          {workspace === "admin"
            ? "Admin"
            : workspace === "center"
              ? "Learning Center"
              : "Parent / Family"}
        </p>
        <nav>
          {workspace ? (
            <>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path === `/views/${workspace}` ? "is-current" : ""}`}
              >
                <Link
                  to="/views/$role"
                  params={{ role: workspace }}
                  aria-current={path === `/views/${workspace}` ? "page" : undefined}
                >
                  {workspace === "admin" ? (
                    <Zap className="size-4 shrink-0" />
                  ) : (
                    <Home className="size-4 shrink-0" />
                  )}
                  {workspace === "admin" ? "Action center" : "Dashboard"}
                </Link>
              </Button>
              {(workspace === "center" ? centerSections : adminSections).map((section) => {
                const Icon = icons[section];
                const current = path === `/views/${workspace}/${section}`;
                return (
                  <Button
                    asChild
                    key={section}
                    variant="ghost"
                    className={`student-nav ${current ? "is-current" : ""}`}
                  >
                    <Link
                      to="/views/$role/$section"
                      params={{ role: workspace, section }}
                      aria-current={current ? "page" : undefined}
                    >
                      <Icon className="size-4 shrink-0" />
                      {workspace === "admin" && section === "billing"
                        ? "Billing & invoices"
                        : sectionLabels[section]}
                    </Link>
                  </Button>
                );
              })}
            </>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path === "/dashboard" ? "is-current" : ""}`}
              >
                <Link to="/dashboard" aria-current={path === "/dashboard" ? "page" : undefined}>
                  <Home className="size-4 shrink-0" />
                  Home
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path.startsWith("/children/") || path === "/parent/children" ? "is-current" : ""}`}
              >
                <Link
                  to="/parent/$section"
                  params={{ section: "children" }}
                  aria-current={
                    path.startsWith("/children/") || path === "/parent/children"
                      ? "page"
                      : undefined
                  }
                >
                  <Users className="size-4 shrink-0" />
                  Children's progress
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path === "/parent/athome" ? "is-current" : ""}`}
              >
                <Link
                  to="/parent/$section"
                  params={{ section: "athome" }}
                  aria-current={path === "/parent/athome" ? "page" : undefined}
                >
                  <HeartHandshake className="size-4 shrink-0" />
                  At-home activities
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path.startsWith("/compass") ? "is-current" : ""}`}
              >
                <Link to="/compass" aria-current={path.startsWith("/compass") ? "page" : undefined}>
                  <Compass className="size-4 shrink-0" />
                  Curiosity profiles
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path === "/parent/requests" ? "is-current" : ""}`}
              >
                <Link
                  to="/parent/$section"
                  params={{ section: "requests" }}
                  aria-current={path === "/parent/requests" ? "page" : undefined}
                >
                  <ClipboardList className="size-4 shrink-0" />
                  Enrolments & requests
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={`student-nav ${path === "/parent/settings" ? "is-current" : ""}`}
              >
                <Link
                  to="/parent/$section"
                  params={{ section: "settings" }}
                  aria-current={path === "/parent/settings" ? "page" : undefined}
                >
                  <Settings className="size-4 shrink-0" />
                  Settings
                </Link>
              </Button>
            </>
          )}
          <Button asChild variant="ghost" className="student-nav">
            <a href="mailto:info@questionscamp.com">
              <CircleHelp className="size-4 shrink-0" />
              Help & contact
            </a>
          </Button>
        </nav>
      </aside>
      <div className="student-content min-w-0">{children}</div>
    </div>
  );
}
