import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

const inputSchema: ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

/**
 * Reads a tool call's input from the JSON the model wrote. Input that is not a JSON object becomes
 * an empty one, which the action's own check then refuses.
 * @param json The JSON text; empty means no input.
 * @returns Returns the input.
 */
export function parseToolInput(json: string): Readonly<Record<string, unknown>> {
  if (json.trim() === '') {
    return {};
  }
  try {
    const result: ZodSafeParseResult<Readonly<Record<string, unknown>>> = inputSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : {};
  } catch {
    return {};
  }
}
