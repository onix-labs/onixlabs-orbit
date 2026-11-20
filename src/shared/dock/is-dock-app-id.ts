import type { DockAppId } from './dock-app-id';

/**
 * Checks that a value has the shape of a docked app's id: a lower-case UUID.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isDockAppId(value: unknown): value is DockAppId {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
}
