/**
 * Reads a whole number above zero from an environment variable the end-to-end tests set.
 * @param value The variable's value.
 * @returns Returns the number, or `undefined` when it is missing or not one.
 */
export function positiveNumber(value: string | undefined): number | undefined {
  const parsed: number = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}
