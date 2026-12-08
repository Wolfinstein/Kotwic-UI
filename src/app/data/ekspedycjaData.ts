import { STAR_MOBS, StarMob } from './mobsData';

export interface ExpeditionMob extends StarMob {
  imageUrl: string;
}

export interface ExpeditionTower {
  id: string;
  mobs: ExpeditionMob[];
}

// The game's asset filenames don't always match our display names 1:1.
const IMAGE_NAME_OVERRIDES: Record<string, string> = {
  Geyron: 'geryon',
  Astrate: 'astarte',
};

// Some mobs' images live under "<name>_300.jpg" instead of "<name>300.jpg".
const UNDERSCORE_SUFFIX_MOBS = new Set([
  'Agrameon', 'Glaaki', 'Andras', 'Astrate', 'Merihim', 'Bokrug', 'Zepar', 'Malphas', 'Hastur',
]);

/** Portrait of a Mapa 2 mob on the game's asset server (shared by the simulator and the Moby tab). */
export function starMobImageUrl(name: string): string {
  const slug = (IMAGE_NAME_OVERRIDES[name] ?? name).toLowerCase();
  const suffix = UNDERSCORE_SUFFIX_MOBS.has(name) ? '_300' : '300';
  return `https://r20.bloodwars.pl/gfx/cevent/mobs/${slug}${suffix}.jpg`;
}

function withImages(mobs: StarMob[]): ExpeditionMob[] {
  return mobs.map(mob => ({ ...mob, imageUrl: starMobImageUrl(mob.name) }));
}

// Not part of the spreadsheet-sourced STAR_MOBS list — no real stats yet, so it
// falls back to the generic placeholder combat math (and the red status marker)
// like any other unimplemented mob.
const YOG_SOTHOTH: ExpeditionMob = {
  name: 'Yog-Sothoth',
  base: { zwinnosc: null, spostrzegawczosc: null, szczescie: null, obrona: null, odpornosc: null, zycie: null },
  imageUrl: 'https://r20.bloodwars.pl/gfx/common/crusade/enemy/enemy-1.png',
};

export const EXPEDITION_TOWERS: ExpeditionTower[] = [
  { id: 'tower-1', mobs: withImages([...STAR_MOBS.slice(0, 5), STAR_MOBS[5]]) },
  { id: 'tower-2', mobs: withImages([...STAR_MOBS.slice(6, 12), STAR_MOBS[12]]) },
  { id: 'tower-3', mobs: withImages([...STAR_MOBS.slice(13, 16), STAR_MOBS[16]]) },
  { id: 'tower-4', mobs: [YOG_SOTHOTH] },
];
