import logo from "@/assets/logo.asset.json";
import kids from "@/assets/kids.asset.json";
import family from "@/assets/family.asset.json";
import virtual from "@/assets/virtual.asset.json";
import person from "@/assets/person.asset.json";
import creative from "@/assets/creative.asset.json";
import compass from "@/assets/compass.asset.json";
import fact from "@/assets/fact.asset.json";
import explorers from "@/assets/explorers.asset.json";
import curiosityLaunch from "@/assets/course-curiosity-launch.jpg.asset.json";
import questionQuest from "@/assets/course-question-quest.jpg.asset.json";
import wonderWorkshop from "@/assets/course-wonder-workshop.jpg.asset.json";
import evidenceExpedition from "@/assets/course-evidence-expedition.jpg.asset.json";
import factFinders from "@/assets/course-fact-finders.jpg.asset.json";
import sourceDetectives from "@/assets/course-source-detectives.jpg.asset.json";
import reasoningRally from "@/assets/course-reasoning-rally.jpg.asset.json";
import storytellingCanopy from "@/assets/course-storytelling-canopy.jpg.asset.json";
import debateDialogue from "@/assets/course-debate-dialogue.jpg.asset.json";
import researchRangers from "@/assets/course-research-rangers.jpg.asset.json";
import buildPrototype from "@/assets/course-build-prototype.jpg.asset.json";
import dataExplorers from "@/assets/course-data-explorers.jpg.asset.json";
import designStudio from "@/assets/course-design-studio.jpg.asset.json";
import projectPioneers from "@/assets/course-project-pioneers.jpg.asset.json";
import capstoneInnovateLead from "@/assets/course-capstone-innovate-lead.jpg.asset.json";

export const brandImages = {
  logo: logo.url,
  kids: kids.url,
  family: family.url,
  virtual: virtual.url,
  person: person.url,
  creative: creative.url,
  compass: compass.url,
  fact: fact.url,
  explorers: explorers.url,
};

type CourseArtwork = { src: string; alt: string };
type CoursePhotoKey = { level_number: number; position: number };

export const COURSE_ARTWORK: Record<string, CourseArtwork> = {
  "1-1": { src: curiosityLaunch.url, alt: "Children launching a curiosity investigation with magnifying glasses" },
  "1-2": { src: questionQuest.url, alt: "Children following an inquiry quest with maps and question cards" },
  "1-3": { src: wonderWorkshop.url, alt: "Children experimenting with magnets, prisms and natural objects" },
  "2-1": { src: evidenceExpedition.url, alt: "Young explorers collecting evidence outdoors" },
  "2-2": { src: factFinders.url, alt: "Children comparing reference books and recording facts" },
  "2-3": { src: sourceDetectives.url, alt: "Young source detectives comparing books and digital information" },
  "3-1": { src: reasoningRally.url, alt: "Children solving a collaborative logic puzzle" },
  "3-2": { src: storytellingCanopy.url, alt: "Children sharing an imaginative story beneath a reading canopy" },
  "3-3": { src: debateDialogue.url, alt: "Students listening and sharing ideas in a respectful dialogue" },
  "4-1": { src: researchRangers.url, alt: "Young researchers recording field observations" },
  "4-2": { src: buildPrototype.url, alt: "Students constructing and testing a bridge prototype" },
  "4-3": { src: dataExplorers.url, alt: "Students exploring patterns with colorful charts and blocks" },
  "5-1": { src: designStudio.url, alt: "Students sketching and prototyping in a design studio" },
  "5-2": { src: projectPioneers.url, alt: "Student team presenting their collaborative project" },
  "5-3": { src: capstoneInnovateLead.url, alt: "Student leading a team presenting an original invention" },
};

export function courseArtwork(course: CoursePhotoKey | null | undefined): CourseArtwork {
  const artwork = course ? COURSE_ARTWORK[`${course.level_number}-${course.position}`] : undefined;
  return artwork ?? { src: brandImages.kids, alt: "Curious children learning together" };
}
