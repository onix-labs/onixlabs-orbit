/**
 * The addresses in a list the user typed, separated by commas or semicolons.
 * @param text The list.
 * @returns Returns each address, trimmed, without empty entries.
 */
export function splitAddresses(text: string | undefined): ReadonlyArray<string> {
  return (text ?? '')
    .split(/[,;]/)
    .map((part: string): string => part.trim())
    .filter((part: string): boolean => part !== '');
}
