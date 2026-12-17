import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent },
  {
    path: 'coin/:id',
    loadComponent: () => import('./coin-detail/coin-detail.component').then((m) => m.CoinDetailComponent),
  },
];
