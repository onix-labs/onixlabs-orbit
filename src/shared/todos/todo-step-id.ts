import type { TodoStepIdBrand } from './todo-step-id-brand';

/**
 * Identifies a to-do's step, unique for ever (`step-` followed by a UUID).
 */
export type TodoStepId = string & TodoStepIdBrand;
