const reserved: RegExp = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/**
 * Makes a title safe as a file or folder name on macOS, Windows and Linux: no separators or
 * characters Windows refuses, no leading dots (hidden files), no reserved device names, and a
 * sensible length.
 * @param name The title.
 * @returns Returns the name; "Untitled" when nothing is left.
 */
export function safeFileName(name: string): string {
  const clean: string = name
    .replace(/[/\\:*?"<>|\u0000-\u001f\u007f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 120)
    .trim();
  if (clean === '') {
    return 'Untitled';
  }
  return reserved.test(clean) ? `_${clean}` : clean;
}
