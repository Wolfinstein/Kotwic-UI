// "Macierz mobów": compares our Mapa 1 (ACT_MOBS) zwinność / spostrzegawczość ranges against
// what the real game showed in expedition reports.
//
// The act a fight was in follows from the party's player levels and the season (see
// actLevelThresholds). Parties mixing players from different acts get a blend of the acts' stats,
// so their fights are left out entirely.
import { ACT_MOBS, STAR_MOBS, StatRange } from '../data/mobsData';
import { ExpeditionReport, ReportEnemy, normalizeReportBoss } from '../data/expedition-reports';

export type MatrixStatKey = 'zwinnosc' | 'spostrzegawczosc';

export const MATRIX_STATS: { key: MatrixStatKey; label: string; report: keyof ReportEnemy }[] = [
  { key: 'zwinnosc', label: 'Zwinność', report: 'agility' },
  { key: 'spostrzegawczosc', label: 'Spostrzegawczość', report: 'perception' },
];

/**
 * - match: observed min and max equal ours.
 * - inside: every sighting is inside our range, but the observed ends don't reach ours (often just
 *   too few samples — low confidence, not necessarily wrong).
 * - outside: at least one sighting falls outside our range — a real discrepancy.
 * - noData: we have a range but no sighting was assigned to this act.
 * - noOurs: sightings exist but we have no range (missing act).
 */
export type CellStatus = 'match' | 'inside' | 'outside' | 'noData' | 'noOurs';

export interface MatrixCell {
  ours: StatRange | null;
  seen: StatRange | null;
  status: CellStatus;
  /** Sightings below our min / above our max. */
  below: number;
  above: number;
}

export interface MatrixRow {
  /** 1-3, from the party's player levels. */
  act: number;
  /** Enemy name as shown in reports — differs from the mob name only for aliased enemies (e.g. "!!XR12-yV" = Robot). */
  enemy: string;
  samples: number;
  cells: Record<MatrixStatKey, MatrixCell>;
  /** Observed życie / obrona / odporność — only filled for acts we have no data for, to show what the missing act looks like. */
  extra?: { zycie: StatRange; obrona: StatRange; odpornosc: StatRange };
}

export interface MobMatrix {
  name: string;
  rows: MatrixRow[];
  totalSamples: number;
  /** Fights left out because the party mixed players from different acts (see isMixedActParty). */
  skippedMixed: number;
  worst: CellStatus | null;
}

/** A boss seen in reports that has no entry in either ACT_MOBS or STAR_MOBS. */
export interface UnknownMob {
  name: string;
  samples: number;
  locations: string[];
  zwinnosc: StatRange;
  spostrzegawczosc: StatRange;
  zycie: StatRange;
}

/** Report enemy names that map onto a differently-named Mapa 1 mob. */
const ENEMY_TO_MOB: Record<string, string> = {
  '!!XR12-yV': 'Robot',
};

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
  return ENEMY_TO_MOB[enemy] ?? enemy;
}

interface Sighting {
  act: number;
  enemy: string;
  hp: number;
  agility: number;
  perception: number;
  defence: number;
  resistance: number;
}

function range(values: number[]): StatRange {
  return { min: Math.min(...values), max: Math.max(...values) };
}

function cellFor(ours: StatRange | null, values: number[]): MatrixCell {
  const seen = values.length ? { min: Math.min(...values), max: Math.max(...values) } : null;
  if (!ours) return { ours, seen, status: seen ? 'noOurs' : 'noData', below: 0, above: 0 };
  if (!seen) return { ours, seen, status: 'noData', below: 0, above: 0 };
  const below = values.filter(v => v < ours.min).length;
  const above = values.filter(v => v > ours.max).length;
  const status: CellStatus = below || above ? 'outside'
    : seen.min === ours.min && seen.max === ours.max ? 'match' : 'inside';
  return { ours, seen, status, below, above };
}

const STATUS_RANK: Record<CellStatus, number> = { match: 0, noData: 1, inside: 2, noOurs: 3, outside: 4 };

export function buildMobMatrices(reports: ExpeditionReport[]): MobMatrix[] {
  const byMob = new Map<string, Sighting[]>();
  const skipped = new Map<string, number>();
  for (const r of reports) {
    const levels = r.players.map(p => p.level);
    const mixed = isMixedActParty(levels, r.season);
    const act = mixed ? 0 : actForParty(levels, r.season);
    for (const e of r.enemies) {
      const mob = mobNameForEnemy(e.name);
      if (!ACT_MOBS.some(m => m.name === mob)) continue;
      if (mixed) {
        skipped.set(mob, (skipped.get(mob) ?? 0) + 1);
        continue;
      }
      const list = byMob.get(mob) ?? [];
      list.push({ act, enemy: e.name, hp: e.hpMax, agility: e.agility, perception: e.perception, defence: e.defence, resistance: e.resistance });
      byMob.set(mob, list);
    }
  }

  return ACT_MOBS.map(mob => {
    const sightings = byMob.get(mob.name) ?? [];
    const enemies = [...new Set(sightings.map(s => s.enemy))].sort();
    if (!enemies.length) enemies.push(mob.name);

    const rows: MatrixRow[] = [];
    for (const act of [1, 2, 3]) {
      const ours = mob.acts[act - 1];
      for (const enemy of enemies) {
        const list = sightings.filter(s => s.enemy === enemy && s.act === act);
        if (!ours && !list.length) continue;
        rows.push({
          act,
          enemy,
          samples: list.length,
          cells: {
            zwinnosc: cellFor(ours?.zwinnosc ?? null, list.map(s => s.agility)),
            spostrzegawczosc: cellFor(ours?.spostrzegawczosc ?? null, list.map(s => s.perception)),
          },
          extra: !ours && list.length ? {
            zycie: range(list.map(s => s.hp)),
            obrona: range(list.map(s => s.defence)),
            odpornosc: range(list.map(s => s.resistance)),
          } : undefined,
        });
      }
    }

    let worst: CellStatus | null = null;
    for (const row of rows) {
      for (const { key } of MATRIX_STATS) {
        const st = row.cells[key].status;
        if (worst === null || STATUS_RANK[st] > STATUS_RANK[worst]) worst = st;
      }
    }
    return { name: mob.name, rows, totalSamples: sightings.length, skippedMixed: skipped.get(mob.name) ?? 0, worst };
  });
}

/** Bosses from reports that we have no stats for at all (neither Mapa 1 nor Mapa 2). */
export function findUnknownMobs(reports: ExpeditionReport[]): UnknownMob[] {
  const known = new Set([...ACT_MOBS, ...STAR_MOBS].map(m => m.name));
  const found = new Map<string, { enemies: ReportEnemy[]; locations: Set<string> }>();
  for (const r of reports) {
    const boss = mobNameForEnemy(normalizeReportBoss(r.boss));
    if (known.has(boss)) continue;
    const entry = found.get(boss) ?? { enemies: [], locations: new Set<string>() };
    entry.enemies.push(...r.enemies.filter(e => e.name === r.boss));
    entry.locations.add(r.location);
    found.set(boss, entry);
  }
  return [...found.entries()]
    .filter(([, v]) => v.enemies.length)
    .map(([name, v]) => ({
      name,
      samples: v.enemies.length,
      locations: [...v.locations].sort(),
      zwinnosc: range(v.enemies.map(e => e.agility)),
      spostrzegawczosc: range(v.enemies.map(e => e.perception)),
      zycie: range(v.enemies.map(e => e.hpMax)),
    }))
    .sort((a, b) => b.samples - a.samples);
}
