import type { TodoSectionIdBrand } from './todo-section-id-brand';

/**
 * Identifies a section of a to-do list, unique for ever (`section-` followed by a UUID).
 */
export type TodoSectionId = string & TodoSectionIdBrand;
