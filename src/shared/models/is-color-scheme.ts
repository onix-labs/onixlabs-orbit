import { ColorScheme } from './color-scheme';

const colorSchemes: ReadonlySet<string> = new Set<string>(Object.values(ColorScheme));

/**
 * Checks that a value names a colour scheme.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isColorScheme(value: string): value is ColorScheme {
  return colorSchemes.has(value);
}
