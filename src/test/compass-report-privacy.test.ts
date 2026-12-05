import { describe, expect, it } from "vitest";
import { canViewItemResponses } from "@/lib/compass-reports";

describe("Compass item-response visibility", () => {
  it("allows the student to read their own student self-report answers", () => {
    expect(canViewItemResponses("student", "student")).toBe(true);
  });
  it("does not expose parent-observer answers in a student view", () => {
    expect(canViewItemResponses("student", "parent")).toBe(false);
  });
  it("never exposes individual answers in parent report views", () => {
    expect(canViewItemResponses("parent", "student")).toBe(false);
    expect(canViewItemResponses("parent", "parent")).toBe(false);
  });
  it("never exposes individual answers in teacher report views", () => {
    expect(canViewItemResponses("teacher", "student")).toBe(false);
    expect(canViewItemResponses("teacher", "parent")).toBe(false);
  });
});