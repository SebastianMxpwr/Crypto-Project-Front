import { Routes } from '@angular/router';

export const routes: Routes = [

    {
        path: 'your-dashboard',
        //Guard
        loadComponent: () => import('./components/Main-Wrapper/main-wrapper.component').then(c => c.MainWrapperComponent)
    },
    {
        path: 'login',
        loadComponent: () => import('./components/Login/login.component').then(c => c.LoginComponent)
    },
    {
        path: 'invesments',
        loadComponent: () => import('./components/inversions/inversions.component').then(c => c.InversionsComponent)
    },
    {
        path: 'currency-status',
        loadComponent: () => import('./components/currency-status/currency-status.component').then(c => c.CurrencyStatusComponent)
    },
    {
        path: 'crypto-charts',
        loadComponent: () => import('./components/crypto-charts/crypto-charts.component').then(c => c.CryptoChartsComponent)
    },
    {
        path: 'side-menu',
        loadComponent: () => import('./components/side-menu/side-menu.component').then(c => c.SideMenuComponent)
    },
    {
        path: '',
        redirectTo: 'your-dashboard'
    },
];
