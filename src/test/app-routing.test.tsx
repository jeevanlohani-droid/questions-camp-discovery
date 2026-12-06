import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { adminSections, centerSections, isWorkspaceSection } from "@/lib/portal-navigation";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    ["/dashboard", "/_authenticated/dashboard"],
    ["/parent/children", "/_authenticated/parent/$section"],
    ["/parent/athome", "/_authenticated/parent/$section"],
    ["/parent/requests", "/_authenticated/parent/$section"],
    ["/student", "/_authenticated/student/"],
    ["/teacher/classes", "/_authenticated/teacher/classes/"],
    ["/teacher/classes/real-class-id", "/_authenticated/teacher/classes/$id"],
    ["/teacher/certification", "/_authenticated/teacher/certification"],
    ["/views/center", "/_authenticated/views/$role/"],
    ["/views/center/teachers", "/_authenticated/views/$role/$section"],
    ["/views/admin", "/_authenticated/views/$role/"],
    ["/views/admin/courses", "/_authenticated/views/$role/$section"],
  ])("resolves %s to its own content page", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });

  it.each([
    ...centerSections.map((section) => ["center", section] as const),
    ...adminSections.map((section) => ["admin", section] as const),
  ])("opens the %s %s workspace section", (role, section) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(isWorkspaceSection(role, section)).toBe(true);
    expect(router.matchRoutes(`/views/${role}/${section}`).at(-1)?.routeId).toBe(
      "/_authenticated/views/$role/$section",
    );
  });

  it("keeps Center and Admin section URLs separate from other roles", () => {
    expect(isWorkspaceSection("parent", "billing")).toBe(false);
    expect(isWorkspaceSection("center", "compliance")).toBe(false);
    expect(isWorkspaceSection("admin", "onboarding")).toBe(false);
  });
});
