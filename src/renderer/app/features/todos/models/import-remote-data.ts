import type { TodosStore } from '../services/todos-store';

/**
 * What the "import from a service" dialog is opened with.
 */
export interface ImportRemoteData {
  readonly store: TodosStore;
}
