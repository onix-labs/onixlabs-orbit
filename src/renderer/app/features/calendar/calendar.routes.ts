import type { Routes } from '@angular/router';

import { PlaceholderPage } from '../../shared/ui/placeholder-page/placeholder-page';

/**
 * The Calendar part's routes.
 */
export const calendarRoutes: Routes = [
  {
    path: '',
    title: 'Calendar · Orbit',
    component: PlaceholderPage,
    data: { heading: 'Calendar', icon: 'calendar', epic: 'Epic 9' },
  },
];
