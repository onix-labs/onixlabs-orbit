import type { ShownTodo } from '../../layout/shown-todo';
import type { AgendaEntry } from './agenda-entry';

/**
 * A day of the agenda as drawn.
 */
export interface AgendaSection {
  readonly key: string;
  readonly heading: string;
  readonly isToday: boolean;
  readonly entries: ReadonlyArray<AgendaEntry>;
  readonly todos: ReadonlyArray<ShownTodo>;
}
