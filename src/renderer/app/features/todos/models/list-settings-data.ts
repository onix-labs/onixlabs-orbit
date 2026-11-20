import type { TodoListSummary } from '@shared/todos/todo-list-summary';

import type { TodosStore } from '../services/todos-store';

/**
 * What the list settings dialog is opened with. The store is passed in because dialogs live
 * outside the part's route, where the store is provided.
 */
export interface ListSettingsData {
  readonly list: TodoListSummary;
  readonly store: TodosStore;
}
