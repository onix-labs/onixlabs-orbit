import { OrbitPartName } from '@shared/actions/orbit-part-name';

/**
 * Reads a part's name from text, such as a query parameter.
 * @param value The text.
 * @param fallback The part to use when the text names none.
 * @returns Returns the part.
 */
export function toPartName(value: string | undefined, fallback: OrbitPartName): OrbitPartName {
  return Object.values(OrbitPartName).find((part: OrbitPartName): boolean => part === value) ?? fallback;
}
