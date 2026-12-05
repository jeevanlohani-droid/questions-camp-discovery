import { describe, expect, it } from "vitest";
import curiosityLaunch from "@/assets/course-curiosity-launch.jpg.asset.json";
import capstoneInnovateLead from "@/assets/course-capstone-innovate-lead.jpg.asset.json";
import { brandImages, COURSE_ARTWORK, courseArtwork } from "@/lib/brand";

const courseKeys = Array.from({ length: 5 }, (_, levelIndex) =>
  Array.from({ length: 3 }, (_, positionIndex) => `${levelIndex + 1}-${positionIndex + 1}`),
).flat();

describe("course artwork", () => {
  it("provides a different photo for every one of the 15 courses", () => {
    const photos = courseKeys.map((key) => {
      const artwork = COURSE_ARTWORK[key];
      if (!artwork) throw new Error(`Missing artwork for ${key}`);
      return artwork.src;
    });

    expect(photos).toHaveLength(15);
    expect(new Set(photos).size).toBe(15);
  });

  it("selects artwork by the course's level and position", () => {
    expect(courseArtwork({ level_number: 1, position: 1 }).src).toBe(curiosityLaunch.url);
    expect(courseArtwork({ level_number: 5, position: 3 }).src).toBe(capstoneInnovateLead.url);
  });

  it("uses the general learning photo only for listings outside the program ladder", () => {
    expect(courseArtwork(null).src).toBe(brandImages.kids);
    expect(courseArtwork({ level_number: 6, position: 1 }).src).toBe(brandImages.kids);
  });
});
