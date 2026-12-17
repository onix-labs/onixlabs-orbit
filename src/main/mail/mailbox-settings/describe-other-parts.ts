/**
 * Says in words which parts of a rule Orbit doesn't edit, from the services' own names for them
 * (`bodyContains`, `markImportance`, `query`).
 * @param names The parts' names.
 * @returns Returns a sentence, or an empty string when there are none.
 */
export function describeOtherParts(names: ReadonlyArray<string>): string {
  if (names.length === 0) {
    return '';
  }
  const words: ReadonlyArray<string> = [...new Set<string>(names)].map((name: string): string =>
    name
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .toLowerCase(),
  );
  return `Also uses ${words.join(', ')}.`;
}
