import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { loadExpeditionReports } from '../../data/expedition-reports';
import { StatRange } from '../../data/mobsData';
import { formatMobRange } from '../../data/mobStatUtils';
import {
  CellStatus, MATRIX_STATS, MatrixCell, MobMatrix, UnknownMob,
  buildMobMatrices, findUnknownMobs,
} from '../../logic/mobMatrix';

const STATUS_LABELS: Record<CellStatus, string> = {
  match: 'Zgodne',
  inside: 'W zakresie, końce nie osiągnięte',
  outside: 'Poza naszym zakresem',
  noData: 'Brak raportów',
  noOurs: 'Brak naszych danych',
};

/** Hand-written notes for mobs whose mismatch has a known structural cause. */
const MOB_NOTES: Record<string, string> = {};

@Component({
  selector: 'app-macierz-mobow',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './macierz-mobow.component.html',
  styleUrl: './macierz-mobow.component.css',
})
export class MacierzMobowComponent implements OnInit {
  readonly stats = MATRIX_STATS;
  readonly statusLabels = STATUS_LABELS;
  readonly legend: CellStatus[] = ['match', 'inside', 'outside', 'noOurs', 'noData'];
  readonly notes = MOB_NOTES;

  loading = signal(true);
  loadError = signal<string | null>(null);
  matrices = signal<MobMatrix[]>([]);
  unknown = signal<UnknownMob[]>([]);
  onlyProblems = signal(false);

  visible = computed(() =>
    this.onlyProblems()
      ? this.matrices().filter(m => m.worst === 'outside' || m.worst === 'noOurs')
      : this.matrices());

  summary = computed(() => {
    const counts: Record<CellStatus, number> = { match: 0, inside: 0, outside: 0, noData: 0, noOurs: 0 };
    for (const m of this.matrices()) {
      for (const row of m.rows) {
        for (const s of MATRIX_STATS) counts[row.cells[s.key].status]++;
      }
    }
    return counts;
  });

  ngOnInit(): void {
    loadExpeditionReports()
      .then(list => {
        this.matrices.set(buildMobMatrices(list));
        this.unknown.set(findUnknownMobs(list));
      })
      .catch(() => this.loadError.set('Nie udało się wczytać raportów. Odśwież stronę, aby spróbować ponownie.'))
      .finally(() => this.loading.set(false));
  }

  fmt(r: StatRange | null): string {
    return formatMobRange(r);
  }

  actLabel(act: number): string {
    return act ? `Akt ${act}` : 'Poza aktami';
  }

  cellTitle(c: MatrixCell): string {
    const parts = [STATUS_LABELS[c.status]];
    if (c.below) parts.push(`${c.below} × poniżej naszego min`);
    if (c.above) parts.push(`${c.above} × powyżej naszego max`);
    return parts.join(' · ');
  }

  /** Marks which end of the observed range breaks ours, so the eye lands on it. */
  endClass(c: MatrixCell, end: 'min' | 'max'): string {
    if (!c.ours || !c.seen) return '';
    if (end === 'min') return c.seen.min < c.ours.min ? 'end-bad' : c.seen.min !== c.ours.min ? 'end-short' : '';
    return c.seen.max > c.ours.max ? 'end-bad' : c.seen.max !== c.ours.max ? 'end-short' : '';
  }
}
