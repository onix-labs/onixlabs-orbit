/**
 * Picks a name that isn't taken, adding " (1)", " (2)"… before the extension, so a download never
 * overwrites a file. Compared without case, because the Mac's disks usually ignore it.
 * @param fileName The name the server suggested.
 * @param taken The names already in the folder, in lower case.
 * @returns Returns a free name.
 */
export function uniqueFileName(fileName: string, taken: ReadonlySet<string>): string {
  const name: string = fileName.trim() === '' ? 'download' : fileName;
  if (!taken.has(name.toLowerCase())) {
    return name;
  }
  // A leading dot starts a hidden file's name, not an extension.
  const dot: number = name.lastIndexOf('.');
  const base: string = dot > 0 ? name.slice(0, dot) : name;
  const extension: string = dot > 0 ? name.slice(dot) : '';
  for (let counter: number = 1; ; counter++) {
    const candidate: string = `${base} (${String(counter)})${extension}`;
    if (!taken.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
}
