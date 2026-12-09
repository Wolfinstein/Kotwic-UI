// "Macierz mobów": Mapa 1 (ACT_MOBS) zwinność / spostrzegawczość per act, as seen in real
// expedition reports. mobsData's ranges for these two stats are taken from here.
//
// The act a fight was in follows from the party's player levels and the season (see
// actLevelThresholds). Parties mixing players from different acts get a blend of the acts' stats,
// so their fights are left out entirely.
import { ACT_MOBS, ENEMY_TO_ACT_MOB, StatRange } from '../data/mobsData';
import { ExpeditionReport } from '../data/expedition-reports';

export type MatrixStatKey = 'zwinnosc' | 'spostrzegawczosc' | 'obrona' | 'odpornosc' | 'zycie';

export const MATRIX_STATS: { key: MatrixStatKey; label: string }[] = [
  { key: 'zwinnosc', label: 'Zwinność' },
  { key: 'spostrzegawczosc', label: 'Spostrzegawczość' },
];

/** Stats shown under the zwinność + spostrzegawczość sum. Szczęście is left out: it is always 0. */
export const MATRIX_EXTRA_STATS: { key: MatrixStatKey; label: string }[] = [
  { key: 'obrona', label: 'Obrona' },
  { key: 'odpornosc', label: 'Odporność' },
  { key: 'zycie', label: 'Życie' },
];

/** Below this many same-act fights a report range is too thin to trust (and isn't copied into mobsData). */
export const MIN_RELIABLE_SAMPLES = 5;

export interface MatrixRow {
  /** 1-3, from the party's player levels. */
  act: number;
  /**
   * Enemy name as shown in reports — differs from the mob name for aliased enemies ("!!XR12-yV" =
   * Robot) and for Romulus i Remus, which has one row per twin.
   */
  enemy: string;
  samples: number;
  /** Observed range per stat, null when no same-act fight was reported. */
  seen: Record<MatrixStatKey, StatRange | null>;
  /** True when mobsData has no stats for this act at all. */
  missingInData: boolean;
}

export interface MobMatrix {
  name: string;
  rows: MatrixRow[];
  /** Fights against this opponent (a twin fight counts once, not once per twin). */
  totalSamples: number;
  /** Fights left out because the party mixed players from different acts (see isMixedActParty). */
  skippedMixed: number;
}

/**
 * Player levels at which a new act starts, per season: act 2 from level 50; act 3 from level 65
 * in seasons 1-13 and from level 80 since season 14. A party with players on both sides of a
 * threshold fights a blend of the two acts' stats, so its fights say nothing definite about either.
 */
export function actLevelThresholds(season: number): number[] {
  return [50, season >= 14 ? 80 : 65];
}

export function isMixedActParty(levels: number[], season: number): boolean {
  return actLevelThresholds(season).some(t => levels.some(l => l < t) && levels.some(l => l >= t));
}

/** Act (1-3) of a party whose players are all in the same act; check isMixedActParty first. */
export function actForParty(levels: number[], season: number): number {
  return 1 + actLevelThresholds(season).filter(t => levels[0] >= t).length;
}

export function mobNameForEnemy(enemy: string): string {
  return ENEMY_TO_ACT_MOB[enemy] ?? enemy;
}

interface Sighting {
  report: number;
  act: number;
  enemy: string;
  agility: number;
  perception: number;
  defence: number;
  resistance: number;
  hp: number;
}

function range(values: number[]): StatRange {
  return { min: Math.min(...values), max: Math.max(...values) };
}

export function buildMobMatrices(reports: ExpeditionReport[]): MobMatrix[] {
  const byMob = new Map<string, Sighting[]>();
  const skipped = new Map<string, number>();
  for (const r of reports) {
    const levels = r.players.map(p => p.level);
    const mixed = isMixedActParty(levels, r.season);
    const act = mixed ? 0 : actForParty(levels, r.season);
    const skippedHere = new Set<string>();
    for (const e of r.enemies) {
      const mob = mobNameForEnemy(e.name);
      if (!ACT_MOBS.some(m => m.name === mob)) continue;
      if (mixed) {
        if (!skippedHere.has(mob)) skipped.set(mob, (skipped.get(mob) ?? 0) + 1);
        skippedHere.add(mob);
        continue;
      }
      const list = byMob.get(mob) ?? [];
      list.push({
        report: r.id, act, enemy: e.name, agility: e.agility, perception: e.perception,
        defence: e.defence, resistance: e.resistance, hp: e.hpMax,
      });
      byMob.set(mob, list);
    }
  }

  return ACT_MOBS.map(mob => {
    const sightings = byMob.get(mob.name) ?? [];
    const enemies = [...new Set(sightings.map(s => s.enemy))].sort();
    if (!enemies.length) enemies.push(...(mob.members?.map(m => m.name) ?? [mob.name]));

    const rows: MatrixRow[] = [];
    for (const act of [1, 2, 3]) {
      const inData = !!mob.acts[act - 1];
      for (const enemy of enemies) {
        const list = sightings.filter(s => s.enemy === enemy && s.act === act);
        if (!inData && !list.length) continue;
        rows.push({
          act,
          enemy,
          samples: list.length,
          seen: {
            zwinnosc: list.length ? range(list.map(s => s.agility)) : null,
            spostrzegawczosc: list.length ? range(list.map(s => s.perception)) : null,
            obrona: list.length ? range(list.map(s => s.defence)) : null,
            odpornosc: list.length ? range(list.map(s => s.resistance)) : null,
            zycie: list.length ? range(list.map(s => s.hp)) : null,
          },
          missingInData: !inData,
        });
      }
    }
    return { name: mob.name, rows, totalSamples: new Set(sightings.map(s => s.report)).size, skippedMixed: skipped.get(mob.name) ?? 0 };
  });
}
