import { mostSpellCheckLanguages } from './most-spell-check-languages';

/**
 * The system's preferred languages matched to those spell-check has: `en-GB` as itself, else as
 * `en`, else as the first `en-…`.
 * @param preferred The system's preferred languages, most preferred first.
 * @param available The languages Electron can check.
 * @returns Returns the matches, most preferred first, without repeats.
 */
export function systemSpellCheckLanguages(
  preferred: ReadonlyArray<string>,
  available: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const matched: Array<string> = [];
  for (const language of preferred) {
    const wanted: string = language.toLowerCase();
    const base: string = wanted.split('-')[0] ?? wanted;
    const match: string | undefined =
      available.find((each: string): boolean => each.toLowerCase() === wanted) ??
      available.find((each: string): boolean => each.toLowerCase() === base) ??
      available.find((each: string): boolean => each.toLowerCase().startsWith(`${base}-`));
    if (match !== undefined && !matched.includes(match)) {
      matched.push(match);
    }
  }
  return matched.slice(0, mostSpellCheckLanguages);
}
