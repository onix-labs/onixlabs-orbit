import type { Routes } from '@angular/router';

import { QuickAddPage } from './pages/quick-add-page/quick-add-page';
import { TodosPage } from './pages/todos-page/todos-page';
import { TodosStore } from './services/todos-store';

/**
 * The To-dos part's routes. The store is provided here, so it lives for the window rather than
 * for one visit to the page.
 */
export const todosRoutes: Routes = [
  { path: '', title: 'To-dos · Orbit', component: TodosPage, providers: [TodosStore] },
  // The small window the quick-add shortcut opens over other apps; drawn without Orbit's strips.
  { path: 'quick-add', title: 'New To-do · Orbit', component: QuickAddPage },
];
