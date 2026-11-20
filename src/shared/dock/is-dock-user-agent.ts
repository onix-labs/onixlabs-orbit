import { DockUserAgent } from './dock-user-agent';

const values: ReadonlySet<string> = new Set<string>(Object.values(DockUserAgent));

/**
 * Checks that a value is one of the {@link DockUserAgent} choices.
 * @param value The value, such as a form field's.
 * @returns Returns `true` when it is.
 */
export function isDockUserAgent(value: unknown): value is DockUserAgent {
  return typeof value === 'string' && values.has(value);
}
