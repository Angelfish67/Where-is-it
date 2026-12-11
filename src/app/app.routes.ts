import type { Routes } from '@angular/router';

import { authGuard, guestGuard } from './services/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'spot/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/guess/guess.page').then((m) => m.GuessPage),
  },
  {
    path: 'spot/:id/result',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/result/result.page').then((m) => m.ResultPage),
  },
  {
    path: 'friends',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/friends/friends.page').then((m) => m.FriendsPage),
  },
  {
    path: 'discover',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/discover/discover.page').then((m) => m.DiscoverPage),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/settings/settings.page').then((m) => m.SettingsPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
