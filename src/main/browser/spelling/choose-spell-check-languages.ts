import { mostSpellCheckLanguages } from './most-spell-check-languages';
import { systemSpellCheckLanguages } from './system-spell-check-languages';

/**
 * The spell-check languages to use: the user's choice, of those available, else the system's.
 * @param chosen The languages the user chose, or none for the system's.
 * @param preferred The system's preferred languages, most preferred first (`en-GB`, `fr-FR`).
 * @param available The languages Electron can check.
 * @returns Returns the languages, or none when none is available.
 */
export function chooseSpellCheckLanguages(
  chosen: ReadonlyArray<string>,
  preferred: ReadonlyArray<string>,
  available: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const known: ReadonlyArray<string> = chosen.filter((language: string): boolean => available.includes(language));
  if (known.length > 0) {
    return known.slice(0, mostSpellCheckLanguages);
  }
  return systemSpellCheckLanguages(preferred, available);
}
