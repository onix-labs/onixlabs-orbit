import type { ZodSafeParseResult, ZodType } from 'zod';

import type { HttpResponse } from './http-response';
import { UnexpectedResponseError } from './unexpected-response-error';

/**
 * Reads a response's JSON body and checks it at the boundary, so nothing unchecked from the
 * network reaches Orbit's models.
 * @param response The response.
 * @param schema The body's schema (a DTO's).
 * @param what What the body is, for the error message.
 * @returns Returns the checked body.
 * @throws UnexpectedResponseError when the body is not JSON or fails its check.
 */
export function parseJsonBody<TBody>(response: HttpResponse, schema: ZodType<TBody>, what: string): TBody {
  let json: unknown;
  try {
    json = JSON.parse(response.body);
  } catch (error: unknown) {
    throw new UnexpectedResponseError(`The ${what} was not JSON.`, response.status, { cause: error });
  }
  const result: ZodSafeParseResult<TBody> = schema.safeParse(json);
  if (!result.success) {
    throw new UnexpectedResponseError(`The ${what} did not have the expected shape.`, response.status, {
      cause: result.error,
    });
  }
  return result.data;
}
