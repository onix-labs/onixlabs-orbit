import type { Routes } from '@angular/router';

import { PlaceholderPage } from '../../shared/ui/placeholder-page/placeholder-page';

/**
 * The Mail part's routes.
 */
export const mailRoutes: Routes = [
  {
    path: '',
    title: 'Mail · Orbit',
    component: PlaceholderPage,
    data: { heading: 'Mail', icon: 'mail', epic: 'Epic 6' },
  },
];
