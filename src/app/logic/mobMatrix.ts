// "Macierz mobów": compares our Mapa 1 (ACT_MOBS) zwinność / spostrzegawczość ranges against
// what the real game showed in expedition reports.
//
// Reports don't say which act a fight was in, so each sighting is assigned to an act using only
// the stats we are NOT testing (życie, obrona, odporność): in the game every stat of a mob rolls
// from one shared position between that act's min and max, so the right act is the one whose
// ranges contain all three values at a consistent position. Sightings that fit no act at all are
// kept apart as "unassigned" — usually a sign of an act we have no data for.
import { ACT_MOBS, STAR_MOBS, ActMob, MobStats, StatRange } from '../data/mobsData';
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
  /** 1-3, or 0 for sightings that fit no act. */
  act: number;
  /** Enemy name as shown in reports — differs from the mob name only for aliased enemies (e.g. "!!XR12-yV" = Robot). */
  enemy: string;
  samples: number;
  cells: Record<MatrixStatKey, MatrixCell>;
  /** Observed życie / obrona / odporność — only filled for unassigned (act 0) rows, to show what the missing act looks like. */
  extra?: { zycie: StatRange; obrona: StatRange; odpornosc: StatRange };
}

export interface MobMatrix {
  name: string;
  rows: MatrixRow[];
  totalSamples: number;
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

export function mobNameForEnemy(enemy: string): string {
  return ENEMY_TO_MOB[enemy] ?? enemy;
}

interface Sighting {
  enemy: string;
  hp: number;
  agility: number;
  perception: number;
  defence: number;
  resistance: number;
}

const CLASSIFY_KEYS: { mob: keyof MobStats; s: keyof Sighting; tol: (r: StatRange) => number }[] = [
  { mob: 'zycie', s: 'hp', tol: r => Math.max(2, r.max * 0.003) },
  { mob: 'obrona', s: 'defence', tol: () => 1 },
  { mob: 'odpornosc', s: 'resistance', tol: () => 1 },
];

/**
 * Picks the act (1-based) whose życie/obrona/odporność ranges fit the sighting best, or 0 if none
 * fits. Neighbouring acts often overlap on those three stats; when more than one act fits, an act
 * where zwinność and spostrzegawczość also fit wins — a fight that is consistent with one of our
 * acts isn't a discrepancy just because it also resembles another. Zwinność/spostrzegawczość only
 * break such ties, so a fight that fits no act on all five stats is still reported.
 */
export function classifyAct(mob: ActMob, s: Sighting): number {
  const fits = fittingActs(mob, s);
  if (!fits.length) return 0;
  const inRange = (r: StatRange | null, v: number) => !r || (v >= r.min && v <= r.max);
  const full = fits.filter(f => {
    const stats = mob.acts[f.act - 1]!;
    return inRange(stats.zwinnosc, s.agility) && inRange(stats.spostrzegawczosc, s.perception);
  });
  const pool = full.length ? full : fits;
  return pool.reduce((a, b) => (b.spread < a.spread ? b : a)).act;
}

function fittingActs(mob: ActMob, s: Sighting): { act: number; spread: number }[] {
  const out: { act: number; spread: number }[] = [];
  mob.acts.forEach((stats, i) => {
    if (!stats) return;
    const positions: number[] = [];
    for (const k of CLASSIFY_KEYS) {
      const r = stats[k.mob];
      if (!r) continue;
      const v = s[k.s] as number;
      const tol = k.tol(r);
      if (v < r.min - tol || v > r.max + tol) return;
      if (r.max > r.min) positions.push(Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min))));
    }
    const spread = positions.length ? Math.max(...positions) - Math.min(...positions) : 0;
    out.push({ act: i + 1, spread });
  });
  return out;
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
  for (const r of reports) {
    for (const e of r.enemies) {
      const mob = mobNameForEnemy(e.name);
      if (!ACT_MOBS.some(m => m.name === mob)) continue;
      const list = byMob.get(mob) ?? [];
      list.push({ enemy: e.name, hp: e.hpMax, agility: e.agility, perception: e.perception, defence: e.defence, resistance: e.resistance });
      byMob.set(mob, list);
    }
  }

  return ACT_MOBS.map(mob => {
    const sightings = byMob.get(mob.name) ?? [];
    const enemies = [...new Set(sightings.map(s => s.enemy))].sort();
    if (!enemies.length) enemies.push(mob.name);

    const rows: MatrixRow[] = [];
    for (const act of [1, 2, 3, 0]) {
      const ours = act ? mob.acts[act - 1] : null;
      for (const enemy of enemies) {
        const list = sightings.filter(s => s.enemy === enemy && classifyAct(mob, s) === act);
        if (!ours && !list.length) continue;
        rows.push({
          act,
          enemy,
          samples: list.length,
          cells: {
            zwinnosc: cellFor(ours?.zwinnosc ?? null, list.map(s => s.agility)),
            spostrzegawczosc: cellFor(ours?.spostrzegawczosc ?? null, list.map(s => s.perception)),
          },
          extra: act === 0 && list.length ? {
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
    return { name: mob.name, rows, totalSamples: sightings.length, worst };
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
