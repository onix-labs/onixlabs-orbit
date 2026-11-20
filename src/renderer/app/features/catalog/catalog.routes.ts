import type { Routes } from '@angular/router';

import { CatalogPage } from './pages/catalog-page/catalog-page';

/**
 * The Pebble catalog's routes: an internal page that shows every building block in light and dark.
 */
export const catalogRoutes: Routes = [{ path: '', title: 'Pebble catalog · Orbit', component: CatalogPage }];
