import type { Routes } from '@angular/router';

import { PlaceholderPage } from '../../shared/ui/placeholder-page/placeholder-page';

/**
 * The To-dos part's routes.
 */
export const todosRoutes: Routes = [
  {
    path: '',
    title: 'To-dos · Orbit',
    component: PlaceholderPage,
    data: { heading: 'To-dos', icon: 'checkbox', epic: 'Epic 10' },
  },
];
