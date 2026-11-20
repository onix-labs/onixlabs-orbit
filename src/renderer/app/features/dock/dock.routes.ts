import type { Routes } from '@angular/router';

import { DockAppPage } from './pages/dock-app-page/dock-app-page';
import { DockAppsPage } from './pages/dock-apps-page/dock-apps-page';

/**
 * The app dock's routes: the management page, and app mode for one docked app. The dock's store is
 * provided at the root, because the shell's side strip shows the dock too.
 */
export const dockRoutes: Routes = [
  { path: '', title: 'Apps · Orbit', component: DockAppsPage },
  { path: ':appId', title: 'App · Orbit', component: DockAppPage },
];
