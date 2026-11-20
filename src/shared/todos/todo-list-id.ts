import type { TodoListIdBrand } from './todo-list-id-brand';

/**
 * Identifies a to-do list, unique for ever (`list-` followed by a UUID).
 */
export type TodoListId = string & TodoListIdBrand;
