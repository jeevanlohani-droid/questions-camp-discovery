export const centerSections = ["teachers", "listings", "students", "branches", "requests"] as const;
export const adminSections = [
  "centers",
  "teachers",
  "students",
  "users",
  "courses",
  "certifications",
  "listings",
  "requests",
] as const;
export const parentSections = ["children", "athome", "requests", "settings"] as const;
export type WorkspaceSection =
  "home" | (typeof centerSections)[number] | (typeof adminSections)[number];
export type ParentSection = "home" | (typeof parentSections)[number];
export const sectionLabels: Record<WorkspaceSection, string> = {
  home: "Dashboard",
  teachers: "Manage teachers",
  listings: "Classes",
  students: "Students",
  branches: "Locations & branches",
  requests: "Booking requests",
  users: "Accounts",
  courses: "Manage courses",
  certifications: "Teacher certifications",
  centers: "Centers",
};
export function isWorkspaceSection(
  role: string,
  section: string,
): section is Exclude<WorkspaceSection, "home"> {
  return (role === "center" ? centerSections : role === "admin" ? adminSections : []).some(
    (s) => s === section,
  );
}
export function isParentSection(section: string): section is Exclude<ParentSection, "home"> {
  return parentSections.some((s) => s === section);
}
