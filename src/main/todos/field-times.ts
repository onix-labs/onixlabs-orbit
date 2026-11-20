import type { TodoField } from './todo-field';

/**
 * When each field of a to-do last changed, as ISO 8601 instants: locally, or at the linked service
 * when a sync took its value.
 */
export type FieldTimes = Readonly<Partial<Record<TodoField, string>>>;
