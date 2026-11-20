import type { Routes } from '@angular/router';

import { PlaceholderPage } from '../../shared/ui/placeholder-page/placeholder-page';

/**
 * The Notes part's routes.
 */
export const notesRoutes: Routes = [
  {
    path: '',
    title: 'Notes · Orbit',
    component: PlaceholderPage,
    data: { heading: 'Notes', icon: 'notes', epic: 'Epic 11' },
  },
];
