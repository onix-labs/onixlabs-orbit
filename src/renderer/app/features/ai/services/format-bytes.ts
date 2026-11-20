const units: ReadonlyArray<string> = ['B', 'KB', 'MB', 'GB', 'TB'];

/**
 * Writes a size the way people read it (`2.0 GB`).
 * @param bytes The size in bytes.
 * @returns Returns the size in words.
 */
export function formatBytes(bytes: number): string {
  let value: number = bytes;
  let unit: number = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit] ?? 'B'}`;
}
