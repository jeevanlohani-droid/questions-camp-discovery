import logo from "@/assets/logo.asset.json";
import kids from "@/assets/kids.asset.json";
import family from "@/assets/family.asset.json";
import virtual from "@/assets/virtual.asset.json";
import person from "@/assets/person.asset.json";
import creative from "@/assets/creative.asset.json";
import compass from "@/assets/compass.asset.json";
import fact from "@/assets/fact.asset.json";
import explorers from "@/assets/explorers.asset.json";

export const brandImages = { logo: logo.url, kids: kids.url, family: family.url, virtual: virtual.url, person: person.url, creative: creative.url, compass: compass.url, fact: fact.url, explorers: explorers.url };
export function courseImage(level: number, modality: string) {
  return level === 3 ? brandImages.creative : modality === "online" ? brandImages.virtual : level === 1 ? brandImages.person : brandImages.explorers;
}