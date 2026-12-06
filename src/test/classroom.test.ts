import { describe, expect, it } from "vitest";
import { assertClassroomSaved } from "@/lib/classroom";

describe("classroom save confirmation", () => {
  it("confirms a returned saved row", () => {
    expect(() => assertClassroomSaved({ data: { id: "saved-session" }, error: null })).not.toThrow();
  });
  it("rejects a write that affected no accessible row", () => {
    expect(() => assertClassroomSaved({ data: null, error: null })).toThrow("Nothing was saved");
  });
  it("surfaces database failures rather than confirming a save", () => {
    expect(() => assertClassroomSaved({ data: null, error: { message: "Permission denied" } })).toThrow("Permission denied");
  });
});