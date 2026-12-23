import { Routes } from '@angular/router';
import { authGuard, bannedGuard, publicGuard, onlyBannedGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home').then((m) => m.HomeComponent),
  },
  {
    path: 'pets',
    loadComponent: () => import('./features/pets/list/pets-list').then((m) => m.PetsListComponent),
  },
  {
    path: 'adoptions',
    loadComponent: () =>
      import('./features/adoptions/adoptions').then((m) => m.AdoptionsComponent),
  },
  {
    path: 'map',
    loadComponent: () => import('./features/pets/map/map').then((m) => m.MapComponent),
  },
  {
    path: 'maps',
    redirectTo: 'map',
    pathMatch: 'full',
  },
  {
    path: 'report',
    loadComponent: () => import('./features/pets/report/report').then((m) => m.ReportComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'ai-search',
    loadComponent: () =>
      import('./features/pets/ai-search/ai-search').then((m) => m.AiSearchComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'reports',
    loadComponent: () => import('./features/pets/reports/reports').then((m) => m.ReportsComponent),
  },
  {
    path: 'reports/:id',
    loadComponent: () => import('./features/pets/detail/detail').then((m) => m.PetDetailComponent),
  },
  // Redirects retrocompatibles de rutas /pets/* antiguas
  { path: 'pets/map', redirectTo: 'map', pathMatch: 'full' },
  { path: 'pets/report', redirectTo: 'report', pathMatch: 'full' },
  { path: 'pets/reports', redirectTo: 'reports', pathMatch: 'full' },
  { path: 'pets/reports/detail/:id', redirectTo: 'reports/:id', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/auth/auth').then((m) => m.AuthComponent),
    canActivate: [publicGuard],
  },
  {
    path: 'register',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'recover',
    loadComponent: () => import('./features/auth/recover/recover').then((m) => m.RecoverComponent),
    canActivate: [publicGuard],
  },
  {
    path: 'banned',
    loadComponent: () => import('./features/auth/banned/banned').then((m) => m.BannedComponent),
    canActivate: [onlyBannedGuard],
  },
  {
    path: 'perfil',
    loadComponent: () => import('./features/perfil/perfil').then((m) => m.PerfilComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'perfil/:id',
    loadComponent: () => import('./features/perfil/perfil').then((m) => m.PerfilComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'ajustes',
    loadComponent: () => import('./features/ajustes/ajustes').then((m) => m.AjustesComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'colecciones',
    loadComponent: () =>
      import('./features/collections/collections').then((m) => m.CollectionsComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'chats',
    loadComponent: () =>
      import('./features/chats/chat-center.component').then((m) => m.ChatCenterComponent),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'mensajes',
    redirectTo: 'chats',
    pathMatch: 'full',
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./features/notifications/notifications-center.component').then(
        (m) => m.NotificationsCenterComponent,
      ),
    canActivate: [authGuard, bannedGuard],
  },
  {
    path: 'dashboard',
    redirectTo: 'perfil',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
