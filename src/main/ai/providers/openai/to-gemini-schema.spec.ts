import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { toGeminiSchema } from './to-gemini-schema';

describe('toGeminiSchema', (): void => {
  it('keeps only the OpenAPI subset Gemini takes, rewriting what it can', (): void => {
    const schema: Readonly<Record<string, unknown>> = z.toJSONSchema(
      z.object({
        to: z.email(),
        count: z.number().int().positive(),
        when: z.iso.datetime(),
        kind: z.literal('meeting'),
        note: z.string().nullable(),
        tags: z.record(z.string(), z.string()),
      }),
      { io: 'input' },
    );
    expect(toGeminiSchema(schema)).toEqual({
      type: 'object',
      properties: {
        to: { type: 'string' },
        count: { type: 'integer', minimum: 0 },
        when: { type: 'string', format: 'date-time' },
        kind: { type: 'string', enum: ['meeting'] },
        note: { type: 'string', nullable: true },
        tags: { type: 'object' },
      },
      required: ['to', 'count', 'when', 'kind', 'note', 'tags'],
    });
  });

  it('turns a union of types into anyOf', (): void => {
    expect(toGeminiSchema({ type: ['string', 'number'] })).toEqual({
      anyOf: [{ type: 'string' }, { type: 'number' }],
    });
  });
});
