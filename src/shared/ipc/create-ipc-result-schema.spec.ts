import * as z from 'zod';
import type { ZodType } from 'zod';
import { describe, expect, it } from 'vitest';

import { createIpcResultSchema } from './create-ipc-result-schema';
import { IpcErrorCode } from './ipc-error-code';
import type { IpcResult } from './ipc-result';

describe('createIpcResultSchema', (): void => {
  const schema: ZodType<IpcResult<number>> = createIpcResultSchema<number>(z.number());

  it('accepts a success carrying a valid value', (): void => {
    expect(schema.safeParse({ ok: true, value: 3 }).success).toBe(true);
  });

  it('refuses a success carrying an invalid value', (): void => {
    expect(schema.safeParse({ ok: true, value: 'three' }).success).toBe(false);
  });

  it('accepts a failure with a known code', (): void => {
    expect(schema.safeParse({ ok: false, code: IpcErrorCode.Failed, message: 'no' }).success).toBe(true);
  });
});
