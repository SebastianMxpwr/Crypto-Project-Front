import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent },
  {
    path: 'coin/:id',
    loadComponent: () => import('./coin-detail/coin-detail.component').then((m) => m.CoinDetailComponent),
  },
  {
    path: 'portfolio',
    loadComponent: () => import('./portfolio/portfolio.component').then((m) => m.PortfolioComponent),
  },
  {
    path: 'bot',
    loadComponent: () => import('./bot/bot.component').then((m) => m.BotComponent),
  },
  {
    path: 'backtest',
    loadComponent: () => import('./backtest/backtest.component').then((m) => m.BacktestComponent),
  },
];
