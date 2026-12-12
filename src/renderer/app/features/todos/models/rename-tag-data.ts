import type { TodosStore } from '../services/todos-store';

/**
 * What the "rename tag" dialog is opened with.
 */
export interface RenameTagData {
  readonly tag: string;
  readonly store: TodosStore;
}
