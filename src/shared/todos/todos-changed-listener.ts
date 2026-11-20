import type { TodosChanged } from './todos-changed';

/**
 * Receives {@link TodosChanged} events.
 */
export type TodosChangedListener = (changed: TodosChanged) => void;
