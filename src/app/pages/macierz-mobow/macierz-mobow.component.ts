import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { loadExpeditionReports } from '../../data/expedition-reports';
import { starMobImageUrl } from '../../data/ekspedycjaData';
import { STAR_MOBS, StarMob, StatRange, actMobImageUrl } from '../../data/mobsData';
import { formatMobRange, scaledRangeForStar } from '../../data/mobStatUtils';
import {
  MATRIX_EXTRA_STATS, MATRIX_STATS, MIN_RELIABLE_SAMPLES, MatrixRow, MobMatrix, buildMobMatrices,
} from '../../logic/mobMatrix';

/** One act tile in the detail view. */
interface ActTile {
  act: number;
  /** First enemy's row — the act's fight count and data flags are the same for every enemy. */
  row: MatrixRow | null;
  /** One row per enemy: a single one for most mobs, one per twin for Romulus i Remus. */
  rows: MatrixRow[];
  thin: boolean;
}

type MapKey = 'M1' | 'M2';

/** One star level of a Mapa 2 mob. */
interface StarRow {
  star: number;
  zw: StatRange | null;
  sp: StatRange | null;
  sum: StatRange | null;
  obrona: StatRange | null;
  odpornosc: StatRange | null;
  zycie: StatRange | null;
}

const MAX_STARS = 12;

@Component({
  selector: 'app-macierz-mobow',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './macierz-mobow.component.html',
  styleUrl: './macierz-mobow.component.css',
})
export class MacierzMobowComponent implements OnInit {
  readonly stats = MATRIX_STATS;
  readonly extraStats = MATRIX_EXTRA_STATS;
  readonly starMobs = STAR_MOBS;
  readonly minReliable = MIN_RELIABLE_SAMPLES;
  readonly imageUrl = actMobImageUrl;
  readonly starImageUrl = starMobImageUrl;

  loading = signal(true);
  loadError = signal<string | null>(null);
  matrices = signal<MobMatrix[]>([]);
  selectedName = signal<string | null>(null);
  map = signal<MapKey>('M1');
  selectedStarName = signal<string | null>(null);

  selectedStar = computed<StarMob | null>(() =>
    STAR_MOBS.find(m => m.name === this.selectedStarName()) ?? STAR_MOBS[0] ?? null);

  /** Stars 1-12 for the selected Mapa 2 mob, scaled from its base stats. */
  starRows = computed<StarRow[]>(() => {
    const mob = this.selectedStar();
    if (!mob) return [];
    const rows: StarRow[] = [];
    for (let star = 1; star <= MAX_STARS; star++) {
      const zw = scaledRangeForStar(mob, 'zwinnosc', star);
      const sp = scaledRangeForStar(mob, 'spostrzegawczosc', star);
      rows.push({
        star, zw, sp,
        sum: zw && sp ? { min: zw.min + sp.min, max: zw.max + sp.max } : null,
        obrona: scaledRangeForStar(mob, 'obrona', star),
        odpornosc: scaledRangeForStar(mob, 'odpornosc', star),
        zycie: scaledRangeForStar(mob, 'zycie', star),
      });
    }
    return rows;
  });

  selected = computed<MobMatrix | null>(() => {
    const list = this.matrices();
    return list.find(m => m.name === this.selectedName()) ?? list[0] ?? null;
  });

  /** Acts 1-3 for the selected mob; acts where the mob doesn't appear at all are dropped. */
  tiles = computed<ActTile[]>(() => {
    const mob = this.selected();
    if (!mob) return [];
    return [1, 2, 3]
      .map(act => {
        const rows = mob.rows.filter(r => r.act === act);
        const row = rows[0] ?? null;
        return { act, row, rows, thin: !!row && row.samples > 0 && row.samples < MIN_RELIABLE_SAMPLES };
      })
      .filter(t => t.row);
  });

  /** Act picked in the switcher; null means "the default for this mob". */
  actChoice = signal<number | null>(null);

  /** The act card on screen: the picked act, else the first act with fights, else the first act. */
  activeTile = computed<ActTile | null>(() => {
    const tiles = this.tiles();
    return tiles.find(t => t.act === this.actChoice())
      ?? tiles.find(t => t.row?.samples)
      ?? tiles[0]
      ?? null;
  });

  hasAct(act: number): boolean {
    return this.tiles().some(t => t.act === act);
  }

  tileFor(act: number): ActTile | undefined {
    return this.tiles().find(t => t.act === act);
  }

  pickAct(act: number): void {
    this.actChoice.set(act);
  }

  ngOnInit(): void {
    loadExpeditionReports()
      .then(list => this.matrices.set(buildMobMatrices(list)))
      .catch(() => this.loadError.set('Nie udało się wczytać raportów. Odśwież stronę, aby spróbować ponownie.'))
      .finally(() => this.loading.set(false));
  }

  select(name: string): void {
    if (this.map() === 'M2') this.selectedStarName.set(name);
    else {
      this.selectedName.set(name);
      this.actChoice.set(null);
    }
  }

  setMap(map: MapKey): void {
    this.map.set(map);
  }

  /** Names in the picker for the current map, in list order. */
  private pickerNames(): string[] {
    return this.map() === 'M2' ? STAR_MOBS.map(m => m.name) : this.matrices().map(m => m.name);
  }

  private currentName(): string | undefined {
    return this.map() === 'M2' ? this.selectedStar()?.name : this.selected()?.name;
  }

  /** Arrow keys move through the mob list. */
  onPickerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const list = this.pickerNames();
    const i = list.indexOf(this.currentName() ?? '');
    const next = list[(i + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    this.select(next);
    (event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-mob="${next}"]`)?.focus();
  }

  /** Which acts a mob appears in, for the picker subtitle (e.g. "Akt 2–3"). */
  actSpan(mob: MobMatrix): string {
    const acts = [...new Set(mob.rows.map(r => r.act))].sort();
    if (!acts.length) return '';
    return acts.length === 1 ? `Akt ${acts[0]}` : `Akt ${acts[0]}–${acts[acts.length - 1]}`;
  }

  /** Zwinność + spostrzegawczość, min with min and max with max. Null unless both are known. */
  sum(row: MatrixRow | null): StatRange | null {
    const zw = row?.seen.zwinnosc;
    const sp = row?.seen.spostrzegawczosc;
    if (!zw || !sp) return null;
    return { min: zw.min + sp.min, max: zw.max + sp.max };
  }

  /** Thousands separated with a thin space, so large życie values stay readable. */
  num(n: number | null | undefined): string {
    return n == null ? '—' : new Intl.NumberFormat('pl-PL').format(n);
  }

  fmt(r: StatRange | null): string {
    return formatMobRange(r);
  }
}
