/**
 * Shows a file's size the way the Finder does.
 * @param bytes The size in bytes.
 * @returns Returns the size, such as "12 KB".
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1000) {
    return `${String(bytes)} bytes`;
  }
  if (bytes < 1_000_000) {
    return `${String(Math.round(bytes / 1000))} KB`;
  }
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
