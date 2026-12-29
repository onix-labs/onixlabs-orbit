import * as z from 'zod';

import type { JsonRecord } from './json-record';

/**
 * A request body a fake service was sent, read as a JSON object.
 * @param body The body.
 * @returns Returns the object; an empty one when there was no body.
 */
export function readJsonRecord(body: string | undefined): JsonRecord {
  return z.record(z.string(), z.unknown()).parse(JSON.parse(body ?? '{}'));
}
