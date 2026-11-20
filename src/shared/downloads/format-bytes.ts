const units: ReadonlyArray<string> = ['KB', 'MB', 'GB', 'TB'];

/**
 * Writes a size the way the Finder does: "512 bytes", "1.5 MB", "12 GB" (powers of 1000).
 * @param bytes The size.
 * @returns Returns the size for people to read.
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1000) {
    return `${String(Math.max(0, Math.round(bytes)))} ${bytes === 1 ? 'byte' : 'bytes'}`;
  }
  let value: number = bytes;
  let unit: string = 'bytes';
  for (const next of units) {
    if (value < 1000) {
      break;
    }
    value /= 1000;
    unit = next;
  }
  const shown: string = value < 10 ? value.toFixed(1).replace(/\.0$/, '') : String(Math.round(value));
  return `${shown} ${unit}`;
}
