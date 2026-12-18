import { DockUnreadSource } from './dock-unread-source';

const values: ReadonlySet<string> = new Set<string>(Object.values(DockUnreadSource));

/**
 * Checks that a value is one of the {@link DockUnreadSource} choices.
 * @param value The value, such as a form field's.
 * @returns Returns `true` when it is.
 */
export function isDockUnreadSource(value: unknown): value is DockUnreadSource {
  return typeof value === 'string' && values.has(value);
}
