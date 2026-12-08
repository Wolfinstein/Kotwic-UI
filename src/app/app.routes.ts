import { Routes } from '@angular/router';
import { FEATURE_FLAGS } from './config/feature-flags.generated';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    loadComponent: () =>
      import('./pages/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'calculator',
    loadComponent: () =>
      import('./pages/calculator/calculator.component').then(m => m.CalculatorComponent)
  },
  {
    path: 'doswiadczenie',
    loadComponent: () =>
      import('./pages/experience/experience.component').then(m => m.ExperienceComponent)
  },
  {
    path: 'umagi',
    loadComponent: () =>
      import('./pages/umagi/umagi.component').then(m => m.UmagiComponent)
  },
  {
    path: 'zadania',
    loadComponent: () =>
      import('./pages/quests/quests.component').then(m => m.QuestsComponent)
  },
  {
    path: 'kuznia',
    loadComponent: () =>
      import('./pages/kuznia/kuznia.component').then(m => m.KuzniaComponent)
  },
  {
    path: 'moby',
    loadComponent: () =>
      import('./pages/moby/moby.component').then(m => m.MobyComponent)
  },
  {
    path: 'podroze',
    loadComponent: () =>
      import('./pages/podroze/podroze.component').then(m => m.PodrozeComponent)
  },
  {
    path: 'ekspedycja',
    loadComponent: () =>
      FEATURE_FLAGS.ekspedycjaEnabled
        ? import('./pages/ekspedycja/ekspedycja.component').then(m => m.EkspedycjaComponent)
        : import('./pages/ekspedycja-disabled/ekspedycja-disabled.component').then(m => m.EkspedycjaDisabledComponent)
  },
  {
    path: 'raporty',
    loadComponent: () =>
      import('./pages/raporty-ekspedycji/raporty-ekspedycji.component').then(m => m.RaportyEkspedycjiComponent)
  },
  {
    path: 'dziennik',
    loadComponent: () =>
      import('./pages/dziennik-ekspedycji/dziennik-ekspedycji.component').then(m => m.DziennikEkspedycjiComponent)
  },
  {
    path: 'macierz-mobow',
    loadComponent: () =>
      import('./pages/macierz-mobow/macierz-mobow.component').then(m => m.MacierzMobowComponent)
  },
  { path: '**', redirectTo: 'home' }
];
