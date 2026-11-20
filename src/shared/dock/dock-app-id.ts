import type { DockAppIdBrand } from './dock-app-id-brand';

/**
 * Identifies one docked app. Kept for as long as the app is docked, and part of its session's name.
 */
export type DockAppId = string & DockAppIdBrand;
