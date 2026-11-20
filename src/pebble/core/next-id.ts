let counter: number = 0;

/**
 * A document-unique id, for linking labels, hints and popups to the elements they describe.
 * @param prefix What the id is for, such as `pebble-text-field`.
 * @returns Returns the id.
 */
export function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${String(counter)}`;
}
