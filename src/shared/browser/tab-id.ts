import type { TabIdBrand } from './tab-id-brand';

/**
 * Identifies one browser tab, unique for the life of the app.
 */
export type TabId = string & TabIdBrand;
