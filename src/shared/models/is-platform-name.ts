import { PlatformName } from './platform-name';

const platformNames: ReadonlySet<string> = new Set<string>(Object.values(PlatformName));

/**
 * Checks that a value names one of the operating systems Orbit runs on.
 * @param value The value, such as Node's `process.platform`.
 * @returns Returns `true` when it does.
 */
export function isPlatformName(value: string): value is PlatformName {
  return platformNames.has(value);
}
