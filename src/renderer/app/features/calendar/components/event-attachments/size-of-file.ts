/**
 * A file's size in words: `2 KB`, `3.4 MB`.
 * @param bytes The size; 0 when the server didn't say.
 * @returns Returns the size, or an empty string for 0.
 */
export function sizeOfFile(bytes: number): string {
  if (bytes <= 0) {
    return '';
  }
  if (bytes < 1024 * 1024) {
    return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
