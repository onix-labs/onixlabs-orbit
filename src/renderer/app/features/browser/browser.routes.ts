import type { Routes } from '@angular/router';

import { BrowserPage } from './pages/browser-page/browser-page';

/**
 * The browser part's routes.
 */
export const browserRoutes: Routes = [{ path: '', title: 'Browser · Orbit', component: BrowserPage }];
