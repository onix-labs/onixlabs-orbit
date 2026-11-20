import { SettingsSection } from './settings-section';

const sections: ReadonlySet<string> = new Set<string>(Object.values(SettingsSection));

/**
 * Checks that a value names one of the settings page's tabs.
 * @param value The value, such as a query parameter.
 * @returns Returns `true` when it does.
 */
export function isSettingsSection(value: string): value is SettingsSection {
  return sections.has(value);
}
