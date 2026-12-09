import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { ACT_MOBS, STAR_MOBS, ActMob, StarMob, StatRange } from '../../data/mobsData';
import { scaledRangeForStar } from '../../data/mobStatUtils';
import { MacierzMobowComponent } from '../macierz-mobow/macierz-mobow.component';

const MAX_STARS = 12;

type MapMode = 'M1' | 'M2';

/** Page tabs; the mob view is the default, the calculator is kept in the URL as ?widok=kalkulator. */
type MobyTab = 'moby' | 'kalkulator';

// M2 (Druga Mapa) per-mob bonus, split by "duo" (exactly 2 players) vs "duo+" (more than 2).
// M1 mobs don't have this data yet — stubbed to 0 per the user's instruction.
const DUO_BONUS: Record<string, { duo: number; duoPlus: number }> = {
  'Geyron': { duo: 0.17, duoPlus: 0.17 },
  'Yig': { duo: 0.24, duoPlus: 0.24 },
  'Alastor': { duo: 0.31, duoPlus: 0.31 },
  'Rakshasa': { duo: 0.38, duoPlus: 0.38 },
  'Shabriri': { duo: 0.45, duoPlus: 0.45 },
  'Zulchequon': { duo: 0.52, duoPlus: 0.69 },
  'Abaddon': { duo: 0.87, duoPlus: 0.52 },
  'Tsathoggua': { duo: 0.97, duoPlus: 0.60 },
  'Agrameon': { duo: 0.91, duoPlus: 0.70 },
  'Glaaki': { duo: 0.80, duoPlus: 0.80 },
  'Andras': { duo: 0.90, duoPlus: 0.90 },
  'Astrate': { duo: 1.06, duoPlus: 1.00 },
  'Merihim': { duo: 1.20, duoPlus: 1.50 },
  'Bokrug': { duo: 1.20, duoPlus: 1.50 },
  'Zepar': { duo: 1.26, duoPlus: 1.60 },
  'Malphas': { duo: 1.26, duoPlus: 1.70 },
  'Hastur': { duo: 3.00, duoPlus: 3.20 },
};

// Star ("Trudność") bonus for M2 mobs only — M1 has no such concept.
const STAR_BONUS: Record<number, number> = {
  1: 0, 2: 0.33, 3: 0.66, 4: 1.00, 5: 1.33, 6: 1.66,
  7: 2.00, 8: 2.33, 9: 2.66, 10: 3.00, 11: 3.33, 12: 3.66,
};

// M1 per-mob bonus — same shape/role as DUO_BONUS above, independent of act.
const M1_DUO_BONUS: Record<string, { duo: number; duoPlus: number }> = {
  'Biały Smok': { duo: 0, duoPlus: 0 },
  'Czarny Smok': { duo: 0, duoPlus: 0 },
  'Feniks': { duo: 0, duoPlus: 0 },
  'Czerwony Smok': { duo: 0, duoPlus: 0 },
  'Hydra': { duo: 0.17, duoPlus: 0.17 },
  'Złoty Smok': { duo: 0.24, duoPlus: 0.24 },
  'Golem': { duo: 0.31, duoPlus: 0.31 },
  'Szlachetny Feniks': { duo: 0.38, duoPlus: 0.38 },
  'Meduza': { duo: 0.45, duoPlus: 0.45 },
  'Arachne': { duo: 0.52, duoPlus: 0.69 },
  'Romulus i Remus': { duo: 0.59, duoPlus: 0.83 },
  'Sfinks': { duo: 0.66, duoPlus: 0.97 },
  'Bazyliszek': { duo: 0.73, duoPlus: 1.11 },
  'Robot': { duo: 0.80, duoPlus: 1.25 },
  'Anubis': { duo: 0.87, duoPlus: 3.56 },
  'Wendigo': { duo: 1.97, duoPlus: 3.3 },
  'Kronos': { duo: 1.01, duoPlus: 4.34 },
};

/**
 * Mapa 1 expedition locations and the mob whose duo/duo+ bonus each one pays. Expedition reports
 * show the bonus follows the location, not the boss fought: an Arachne killed in Złota Wieża pays
 * Złoty Smok's 0.24, in Pajęcza Przepaść Arachne's own 0.52 / 0.69. `mobs` lists every boss the
 * location can roll (home mob first), as seen in the reports; Gargulec and quest ghosts left out.
 */
const M1_LOCATIONS: { name: string; mob: string; mobs: string[] }[] = [
  { name: 'Biała Wieża', mob: 'Biały Smok', mobs: ['Biały Smok', 'Czarny Smok', 'Hydra'] },
  { name: 'Pustynia Rozpaczy', mob: 'Czarny Smok', mobs: ['Czarny Smok', 'Feniks', 'Złoty Smok'] },
  { name: 'Pustynia Efermeh', mob: 'Feniks', mobs: ['Feniks', 'Czerwony Smok', 'Golem'] },
  { name: 'Oaza Gorących Źródeł', mob: 'Czerwony Smok', mobs: ['Czerwony Smok', 'Hydra', 'Meduza'] },
  { name: 'Wielki Step', mob: 'Hydra', mobs: ['Hydra', 'Złoty Smok', 'Szlachetny Feniks'] },
  { name: 'Złota Wieża', mob: 'Złoty Smok', mobs: ['Złoty Smok', 'Golem', 'Arachne'] },
  { name: 'Palec Diabła', mob: 'Golem', mobs: ['Golem', 'Meduza', 'Romulus i Remus'] },
  { name: 'Pustynia Efermeh II', mob: 'Szlachetny Feniks', mobs: ['Szlachetny Feniks', 'Arachne', 'Sfinks'] },
  { name: 'Kamienne Bagna', mob: 'Meduza', mobs: ['Meduza', 'Romulus i Remus', 'Bazyliszek'] },
  { name: 'Pajęcza Przepaść', mob: 'Arachne', mobs: ['Arachne', 'Sfinks', 'Robot'] },
  { name: 'Wielki Step II', mob: 'Romulus i Remus', mobs: ['Romulus i Remus', 'Bazyliszek'] },
  { name: 'Góry Mądrości', mob: 'Sfinks', mobs: ['Sfinks', 'Anubis'] },
  { name: 'Skorupia Pustynia', mob: 'Bazyliszek', mobs: ['Bazyliszek', 'Wendigo'] },
  { name: 'Góry Przemiany', mob: 'Robot', mobs: ['Robot', 'Anubis'] },
  { name: 'Świątynia Śmierci', mob: 'Anubis', mobs: ['Anubis', 'Wendigo'] },
  { name: 'Pole Wielu Kości', mob: 'Wendigo', mobs: ['Wendigo'] },
  { name: 'Talerz Kronosa', mob: 'Kronos', mobs: ['Kronos'] },
];

/** Ekspedycja picker options per Mapa 1 mob, built once so the select gets a stable array. */
const LOCATION_OPTIONS_BY_MOB = new Map<string, { label: string; value: string }[]>();
for (const l of M1_LOCATIONS) {
  for (const mob of l.mobs) {
    const list = LOCATION_OPTIONS_BY_MOB.get(mob) ?? [];
    list.push({ label: l.name, value: l.name });
    LOCATION_OPTIONS_BY_MOB.set(mob, list);
  }
}

interface CalcResult {
  min: number;
  max: number;
  formulaMin: string;
  formulaMax: string;
}

@Component({
  selector: 'app-moby',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule, InputNumberModule, MacierzMobowComponent],
  templateUrl: './moby.component.html',
  styleUrl: './moby.component.css'
})
export class MobyComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  tab: MobyTab = this.route.snapshot.queryParamMap.get('widok') === 'kalkulator' ? 'kalkulator' : 'moby';

  setTab(tab: MobyTab): void {
    if (this.tab === tab) return;
    this.tab = tab;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { widok: tab === 'kalkulator' ? 'kalkulator' : null },
      replaceUrl: true,
    });
  }

  readonly mapOptions = [
    { label: 'M1 — Akt 1-3', value: 'M1' },
    { label: 'M2 — Gwiazdki', value: 'M2' },
  ];

  readonly actMobOptions = ACT_MOBS.map(m => ({ label: m.name, value: m.name }));
  readonly starMobOptions = STAR_MOBS.map(m => ({ label: m.name, value: m.name }));

  mapMode: MapMode | null = null;
  selectedActMobName: string | null = null;
  selectedStarMobName: string | null = null;
  /** Mapa 1 expedition location: it, not the mob, decides the duo/duo+ bonus. */
  selectedLocation: string | null = null;

  // The act (M1) or star level (M2) whose życie feeds the formula below.
  selectedAct: number | null = null;
  selectedStar: number | null = null;

  onMapModeChange(): void {
    this.selectedActMobName = null;
    this.selectedStarMobName = null;
    this.selectedLocation = null;
    this.selectedAct = null;
    this.selectedStar = null;
  }

  onMobChange(): void {
    // Pre-pick the mob's home location; the user changes it when the mob turned up elsewhere.
    if (this.mapMode === 'M1') {
      this.selectedLocation = M1_LOCATIONS.find(l => l.mob === this.selectedActMobName)?.name
        ?? this.locationOptions[0]?.value ?? null;
    }
    this.selectedAct = null;
    this.selectedStar = null;
  }

  // ── Expedition parameters ──
  playerCount: number | null = 1;
  founderLevel: number | null = 1;
  levelSum: number | null = 1;
  huntingBonus: number | null = 0;

  readonly erudytaOptions = [0, 0.05, 0.15, 0.25, 0.35, 0.50].map(v => ({ label: `${v}`, value: v }));
  readonly bystrzakOptions = [0, 0.20].map(v => ({ label: `${v}`, value: v }));
  readonly filozofOptions = [0, 1, 1.02, 1.04, 1.06, 1.08, 1.10].map(v => ({ label: `${v}`, value: v }));
  readonly potegaOptions = [0, 0.07, 0.14, 0.20, 0.25, 0.30, 0.37, 0.44, 0.50, 0.55, 0.60, 0.67, 0.74, 0.80, 0.85, 0.90]
    .map(v => ({ label: `${v}`, value: v }));

  erudyta: number | null = 0.50;
  bystrzak: number | null = 0.20;
  filozof: number | null = 1.10;
  potega: number | null = 0.90;

  /** Mapa 1 locations where the selected mob can turn up — only those can set its bonus. */
  get locationOptions(): { label: string; value: string }[] {
    return (this.selectedActMobName && LOCATION_OPTIONS_BY_MOB.get(this.selectedActMobName)) || [];
  }

  get selectedActMob(): ActMob | null {
    return ACT_MOBS.find(m => m.name === this.selectedActMobName) ?? null;
  }

  get selectedStarMob(): StarMob | null {
    return STAR_MOBS.find(m => m.name === this.selectedStarMobName) ?? null;
  }

  /** Acts the selected Mapa 1 mob has data for. */
  get actOptions(): { label: string; value: number }[] {
    const mob = this.selectedActMob;
    if (!mob) return [];
    return mob.acts.flatMap((a, i) => a ? [{ label: `Akt ${i + 1}`, value: i + 1 }] : []);
  }

  readonly starOptions = Array.from({ length: MAX_STARS }, (_, i) => ({ label: `${i + 1}`, value: i + 1 }));

  /** Życie range of the currently selected record (act row for M1, star row for M2). */
  get selectedZycie(): StatRange | null {
    if (this.mapMode === 'M1' && this.selectedActMob && this.selectedAct) {
      return this.selectedActMob.acts[this.selectedAct - 1]?.zycie ?? null;
    }
    if (this.mapMode === 'M2' && this.selectedStarMob && this.selectedStar) {
      return scaledRangeForStar(this.selectedStarMob, 'zycie', this.selectedStar);
    }
    return null;
  }

  /**
   * "Mnożnik dla potwora" — duo/duo+ bonus, gated purely by player count
   * (2 → duo, >2 → duo+, solo → 0). Act/star played has no bearing on this value.
   * M2 takes it from the selected mob (DUO_BONUS); M1 from the expedition location's
   * home mob (M1_LOCATIONS → M1_DUO_BONUS), whichever mob was actually fought.
   */
  get monsterBonus(): number {
    const players = this.playerCount ?? 1;

    const table = this.mapMode === 'M2' ? DUO_BONUS
      : this.mapMode === 'M1' ? M1_DUO_BONUS
      : null;
    const mobName = this.mapMode === 'M2' ? this.selectedStarMob?.name
      : this.mapMode === 'M1' ? M1_LOCATIONS.find(l => l.name === this.selectedLocation)?.mob
      : null;
    if (!table || !mobName) return 0;

    const entry = table[mobName];
    if (!entry) return 0;
    if (players === 2) return entry.duo;
    if (players > 2) return entry.duoPlus;
    return 0;
  }

  /** "Bonus z gwiazdek" — star difficulty. Only applies to M2; M1 has no such concept. */
  get starBonus(): number {
    if (this.mapMode !== 'M2' || !this.selectedStar) return 0;
    return STAR_BONUS[this.selectedStar] ?? 0;
  }

  get canCompute(): boolean {
    return !!this.selectedZycie && !!this.founderLevel && !!this.levelSum;
  }

  /**
   * Level sum the game divides by. In a party of 2–3 the founder's share (poziom / suma) is capped
   * at 1 / players, so a founder who out-levels the party is counted as if everyone had the
   * founder's level: the divisor is max(suma, players × poziom), e.g. 58/46/58 in a trio → 174.
   * Parties of 4+ use the plain level sum (every such report fits it, none fits the cap).
   */
  get effectiveLevelSum(): number {
    const suma = this.levelSum || 1;
    const players = Math.max(1, this.playerCount ?? 1);
    if (players < 2 || players > 3) return suma;
    return Math.max(suma, players * (this.founderLevel ?? 0));
  }

  private compute(zycie: number): number {
    const poziom = this.founderLevel ?? 0;
    const suma = this.effectiveLevelSum;
    const mnoznik = this.monsterBonus;
    const erud = this.erudyta ?? 0;
    const byst = this.bystrzak ?? 0;
    const pot = this.potega ?? 0;
    const polowanie = this.huntingBonus ?? 0;
    const gwiazdki = this.starBonus;
    const filozof = this.filozof ?? 0;

    return (
      ((zycie * poziom) / suma) *
      (1 + mnoznik) *
      (1 + erud + byst + pot + polowanie) *
      (1 + gwiazdki) *
      2 *
      4 *
      filozof
    );
  }

  private buildFormula(zycie: number): string {
    const poziom = this.founderLevel ?? 0;
    const suma = this.effectiveLevelSum;
    const mnoznik = this.monsterBonus;
    const erud = this.erudyta ?? 0;
    const byst = this.bystrzak ?? 0;
    const pot = this.potega ?? 0;
    const polowanie = this.huntingBonus ?? 0;
    const gwiazdki = this.starBonus;
    const filozof = this.filozof ?? 0;

    return `((${zycie} × ${poziom}) / ${suma}) × (1 + ${mnoznik}) × (1 + ${erud} + ${byst} + ${pot} + ${polowanie}) × (1 + ${gwiazdki}) × 2 × 4 × ${filozof}`;
  }

  get result(): CalcResult | null {
    const zycie = this.selectedZycie;
    if (!zycie || !this.founderLevel || !this.levelSum) return null;
    return {
      min: Math.floor(this.compute(zycie.min)),
      max: Math.floor(this.compute(zycie.max)),
      formulaMin: this.buildFormula(zycie.min),
      formulaMax: this.buildFormula(zycie.max),
    };
  }

  formatNumber(n: number): string {
    return new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }).format(n);
  }
}
