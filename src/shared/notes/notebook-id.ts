import type { NotebookIdBrand } from './notebook-id-brand';

/**
 * Identifies a notebook. Never reused, even after the notebook is deleted.
 */
export type NotebookId = string & NotebookIdBrand;
