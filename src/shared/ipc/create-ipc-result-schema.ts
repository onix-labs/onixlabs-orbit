import * as z from 'zod';
import type { ZodType } from 'zod';

import { IpcErrorCode } from './ipc-error-code';
import type { IpcResult } from './ipc-result';

/**
 * Builds the schema that checks a response envelope, success or failure, around a value schema.
 * @param value The schema of the value a successful response carries.
 * @returns Returns the envelope schema.
 */
export function createIpcResultSchema<TValue>(value: ZodType<TValue>): ZodType<IpcResult<TValue>> {
  return z.discriminatedUnion('ok', [
    z.object({ ok: z.literal(true), value }),
    z.object({ ok: z.literal(false), code: z.enum(IpcErrorCode), message: z.string() }),
  ]);
}
