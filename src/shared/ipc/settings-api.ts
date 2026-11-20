import type { OrbitSettings } from '../models/orbit-settings';
import type { SettingsUpdate } from '../models/settings-update';
import type { SettingsChangedListener } from './settings-changed-listener';
import type { Unsubscribe } from './unsubscribe';

/**
 * Reading and changing the app-wide settings.
 */
export interface SettingsApi {
  get(): Promise<OrbitSettings>;
  update(update: SettingsUpdate): Promise<OrbitSettings>;
  onChanged(listener: SettingsChangedListener): Unsubscribe;
}
