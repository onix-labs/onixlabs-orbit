import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';

import { AppPath } from './app-path';
import { setupGuard } from './shell/setup-guard';

/**
 * The top-level routes. Every part is lazy, so a window only loads what it shows.
 */
export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: AppPath.Browser },
  {
    path: AppPath.Browser,
    canMatch: [setupGuard],
    loadChildren: async (): Promise<Routes> => (await import('./features/browser/browser.routes')).browserRoutes,
  },
  {
    path: AppPath.Mail,
    loadChildren: async (): Promise<Routes> => (await import('./features/mail/mail.routes')).mailRoutes,
  },
  {
    path: AppPath.Calendar,
    loadChildren: async (): Promise<Routes> => (await import('./features/calendar/calendar.routes')).calendarRoutes,
  },
  {
    path: AppPath.Todos,
    loadChildren: async (): Promise<Routes> => (await import('./features/todos/todos.routes')).todosRoutes,
  },
  {
    path: AppPath.Notes,
    loadChildren: async (): Promise<Routes> => (await import('./features/notes/notes.routes')).notesRoutes,
  },
  {
    path: AppPath.Assistant,
    loadChildren: async (): Promise<Routes> => (await import('./features/ai/ai.routes')).aiRoutes,
  },
  {
    path: AppPath.Settings,
    loadChildren: async (): Promise<Routes> => (await import('./features/settings/settings.routes')).settingsRoutes,
  },
  {
    path: AppPath.Setup,
    title: 'Welcome · Orbit',
    loadComponent: async (): Promise<Type<unknown>> =>
      (await import('./features/settings/pages/setup-page/setup-page')).SetupPage,
  },
  {
    path: AppPath.Catalog,
    loadChildren: async (): Promise<Routes> => (await import('./features/catalog/catalog.routes')).catalogRoutes,
  },
  {
    path: AppPath.Downloads,
    loadChildren: async (): Promise<Routes> => (await import('./features/downloads/downloads.routes')).downloadsRoutes,
  },
  {
    path: AppPath.Apps,
    loadChildren: async (): Promise<Routes> => (await import('./features/dock/dock.routes')).dockRoutes,
  },
  {
    path: AppPath.Popup,
    loadChildren: async (): Promise<Routes> => (await import('./features/popup/popup.routes')).popupRoutes,
  },
  { path: '**', redirectTo: AppPath.Browser },
];
