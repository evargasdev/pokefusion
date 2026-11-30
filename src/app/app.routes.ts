import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./features/fusion/fusion.routes').then(({ fusionRoutes }) => fusionRoutes),
  },
  { path: '**', redirectTo: '' },
];
