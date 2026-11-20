import type { Routes } from '@angular/router';

import { BrowserPage } from './pages/browser-page/browser-page';
import { BrowserStore } from './services/browser-store';

/**
 * The browser part's routes. The store is provided here, so it lives for the window rather than
 * for one visit to the page.
 */
export const browserRoutes: Routes = [
  { path: '', title: 'Browser · Orbit', component: BrowserPage, providers: [BrowserStore] },
];
