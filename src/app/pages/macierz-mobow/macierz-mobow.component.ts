import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { loadExpeditionReports } from '../../data/expedition-reports';
import { StatRange, actMobImageUrl } from '../../data/mobsData';
import { formatMobRange } from '../../data/mobStatUtils';
import {
  MATRIX_STATS, MIN_RELIABLE_SAMPLES, MatrixRow, MobMatrix, buildMobMatrices,
} from '../../logic/mobMatrix';

/** One act tile in the detail view. */
interface ActTile {
  act: number;
  row: MatrixRow | null;
  thin: boolean;
}

@Component({
  selector: 'app-macierz-mobow',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './macierz-mobow.component.html',
  styleUrl: './macierz-mobow.component.css',
})
export class MacierzMobowComponent implements OnInit {
  readonly stats = MATRIX_STATS;
  readonly minReliable = MIN_RELIABLE_SAMPLES;
  readonly imageUrl = actMobImageUrl;

  loading = signal(true);
  loadError = signal<string | null>(null);
  matrices = signal<MobMatrix[]>([]);
  selectedName = signal<string | null>(null);

  selected = computed(() => {
    const list = this.matrices();
    return list.find(m => m.name === this.selectedName()) ?? list[0] ?? null;
  });

  /** Acts 1-3 for the selected mob; acts where the mob doesn't appear at all are dropped. */
  tiles = computed<ActTile[]>(() => {
    const mob = this.selected();
    if (!mob) return [];
    return [1, 2, 3]
      .map(act => {
        const row = mob.rows.find(r => r.act === act) ?? null;
        return { act, row, thin: !!row && row.samples > 0 && row.samples < MIN_RELIABLE_SAMPLES };
      })
      .filter(t => t.row);
  });

  ngOnInit(): void {
    loadExpeditionReports()
      .then(list => this.matrices.set(buildMobMatrices(list)))
      .catch(() => this.loadError.set('Nie udało się wczytać raportów. Odśwież stronę, aby spróbować ponownie.'))
      .finally(() => this.loading.set(false));
  }

  select(name: string): void {
    this.selectedName.set(name);
  }

  /** Arrow keys move through the mob list. */
  onPickerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const list = this.matrices();
    const i = list.findIndex(m => m.name === this.selected()?.name);
    const next = list[(i + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    this.select(next.name);
    (event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-mob="${next.name}"]`)?.focus();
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

  fmt(r: StatRange | null): string {
    return formatMobRange(r);
  }
}
