import { releaseVersionPattern } from './release-version-pattern';

function numbersOf(version: string): ReadonlyArray<number> | undefined {
  return releaseVersionPattern
    .exec(version)
    ?.slice(1)
    .map((part: string): number => Number(part));
}

/**
 * Whether a released version is newer than this Orbit.
 * @param candidate The released version.
 * @param current This Orbit's version.
 * @returns Returns `true` only when it is certain: never for a version it can't read.
 */
export function isNewerVersion(candidate: string, current: string): boolean {
  const theirs: ReadonlyArray<number> | undefined = numbersOf(candidate);
  const ours: ReadonlyArray<number> | undefined = numbersOf(current);
  if (theirs === undefined || ours === undefined) {
    return false;
  }
  for (const [index, part] of theirs.entries()) {
    const other: number = ours[index] ?? 0;
    if (part !== other) {
      return part > other;
    }
  }
  return false;
}
