import type { OrbitSettings } from '../models/orbit-settings';

/**
 * Receives the settings each time they change.
 */
export type SettingsChangedListener = (settings: OrbitSettings) => void;
