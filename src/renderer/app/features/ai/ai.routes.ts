import type { Routes } from '@angular/router';

import { PlaceholderPage } from '../../shared/ui/placeholder-page/placeholder-page';

/**
 * The assistant's routes: AI connections, the activity log and usage.
 */
export const aiRoutes: Routes = [
  {
    path: '',
    title: 'Assistant · Orbit',
    component: PlaceholderPage,
    data: { heading: 'Assistant', icon: 'sparkles', epic: 'Epic 7' },
  },
];
