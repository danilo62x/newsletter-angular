import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Autenticação (layout em branco) — casada antes dos shells de layout
  {
    path: 'login',
    loadComponent: () => import('./pages/public/login.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'registro',
    loadComponent: () => import('./pages/public/register.component').then((m) => m.RegisterPageComponent),
  },

  // Área logada (guardada, layout com sidebar)
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/app/dashboard.component').then((m) => m.DashboardPageComponent),
      },
      {
        path: 'campanhas',
        pathMatch: 'full',
        loadComponent: () => import('./pages/app/campaigns.component').then((m) => m.CampaignsPageComponent),
      },
      {
        path: 'campanhas/:id',
        loadComponent: () =>
          import('./pages/app/campaign-editor.component').then((m) => m.CampaignEditorPageComponent),
      },
      {
        path: 'assinantes',
        loadComponent: () => import('./pages/app/subscribers.component').then((m) => m.SubscribersPageComponent),
      },
      {
        path: 'segmentos',
        loadComponent: () => import('./pages/app/segments.component').then((m) => m.SegmentsPageComponent),
      },
      {
        path: 'automacoes',
        loadComponent: () => import('./pages/app/automations.component').then((m) => m.AutomationsPageComponent),
      },
      {
        path: 'relatorios',
        loadComponent: () => import('./pages/app/reports.component').then((m) => m.ReportsPageComponent),
      },
      {
        path: 'configuracoes',
        loadComponent: () => import('./pages/app/settings.component').then((m) => m.SettingsPageComponent),
      },
    ],
  },

  // A newsletter pública (navbar + rodapé)
  {
    path: '',
    loadComponent: () =>
      import('./components/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/public/home.component').then((m) => m.HomePageComponent),
      },
      {
        path: 'edicoes',
        loadComponent: () => import('./pages/public/archive.component').then((m) => m.ArchivePageComponent),
      },
      {
        path: 'edicao/:slug',
        loadComponent: () => import('./pages/public/issue.component').then((m) => m.IssuePageComponent),
      },
      {
        path: 'assinar',
        loadComponent: () => import('./pages/public/subscribe.component').then((m) => m.SubscribePageComponent),
      },
      {
        path: 'sobre',
        loadComponent: () => import('./pages/public/about.component').then((m) => m.AboutPageComponent),
      },
    ],
  },

  // 404
  {
    path: '**',
    loadComponent: () => import('./pages/app/not-found.component').then((m) => m.NotFoundPageComponent),
  },
];
