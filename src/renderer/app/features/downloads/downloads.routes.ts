import type { Routes } from '@angular/router';

import { DownloadsPage } from './pages/downloads-page/downloads-page';

/**
 * The downloads part's routes.
 */
export const downloadsRoutes: Routes = [{ path: '', title: 'Downloads · Orbit', component: DownloadsPage }];
