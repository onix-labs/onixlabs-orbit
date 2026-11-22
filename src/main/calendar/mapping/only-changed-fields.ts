import type { EventField } from '../storage/event-field';

/**
 * A request body with only the parts of an event that changed, for an update. Keys no field names
 * (a repeat, say) are left for the caller to decide.
 * @param body The whole body.
 * @param keysOf Each field's keys in the body.
 * @param fields The parts that changed; `undefined` sends everything (a change queued before Orbit
 * recorded which parts changed).
 * @returns Returns the trimmed body.
 */
export function onlyChangedFields(
  body: Readonly<Record<string, unknown>>,
  keysOf: ReadonlyMap<EventField, ReadonlyArray<string>>,
  fields: ReadonlyArray<EventField> | undefined,
): Record<string, unknown> {
  if (fields === undefined) {
    return { ...body };
  }
  const dropped: ReadonlySet<string> = new Set<string>(
    [...keysOf].flatMap(([field, keys]: [EventField, ReadonlyArray<string>]): ReadonlyArray<string> =>
      fields.includes(field) ? [] : keys,
    ),
  );
  return Object.fromEntries(Object.entries(body).filter(([key]: [string, unknown]): boolean => !dropped.has(key)));
}
