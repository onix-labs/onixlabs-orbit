import type { Route, Routes } from '@angular/router';

import { AppPath } from './app-path';
import type { PlaceholderRoute } from './placeholder-route';
import type { PlaceholderPage } from './shared/ui/placeholder-page/placeholder-page';

/**
 * The top-level routes. Every part is lazy, so a window only loads what it shows.
 */
export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: AppPath.Browser },
  {
    path: AppPath.Browser,
    loadChildren: async (): Promise<Routes> => (await import('./features/browser/browser.routes')).browserRoutes,
  },
  {
    path: AppPath.Settings,
    loadChildren: async (): Promise<Routes> => (await import('./features/settings/settings.routes')).settingsRoutes,
  },
  ...placeholderRoutes().map((part: PlaceholderRoute): Route => ({
    path: part.path,
    title: `${part.title} · Orbit`,
    data: { heading: part.title, icon: part.icon, epic: part.epic },
    loadComponent: async (): Promise<typeof PlaceholderPage> =>
      (await import('./shared/ui/placeholder-page/placeholder-page')).PlaceholderPage,
  })),
  { path: '**', redirectTo: AppPath.Browser },
];

function placeholderRoutes(): ReadonlyArray<PlaceholderRoute> {
  return [
    { path: AppPath.Mail, title: 'Mail', icon: 'mail', epic: 'Epic 6' },
    { path: AppPath.Calendar, title: 'Calendar', icon: 'calendar', epic: 'Epic 9' },
    { path: AppPath.Todos, title: 'To-dos', icon: 'checkbox', epic: 'Epic 10' },
    { path: AppPath.Notes, title: 'Notes', icon: 'notes', epic: 'Epic 11' },
  ];
}
