import type { TodoIdBrand } from './todo-id-brand';

/**
 * Identifies a to-do, unique for ever (`todo-` followed by a UUID).
 */
export type TodoId = string & TodoIdBrand;
