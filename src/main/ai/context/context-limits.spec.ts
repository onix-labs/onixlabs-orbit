import { describe, expect, it } from 'vitest';

import { ContextLimits } from './context-limits';
import { contextWindowOf } from './context-window-of';

describe('contextWindowOf', (): void => {
  it('knows a family of models by the start of its name', (): void => {
    expect(contextWindowOf('claude-opus-5-5')).toBe(200_000);
    expect(contextWindowOf('gpt-4.1-mini-2025-04-14')).toBe(1_000_000);
  });

  it('takes a small window for a model it does not know', (): void => {
    expect(contextWindowOf('llama3.2:3b')).toBe(32_000);
  });
});

describe('ContextLimits', (): void => {
  it('sets aside the instructions, the tools and room for the answer', (): void => {
    const limits: ContextLimits = new ContextLimits();

    expect(limits.forMessages('claude-opus-5-5', 'a'.repeat(3000), 'b'.repeat(3000))).toBe(200_000 - 64_000 - 2000);
    expect(limits.forMessages('llama3.2:3b', '', '')).toBe(16_000);
  });

  it('uses the window and answer length the service reported', (): void => {
    const limits: ContextLimits = new ContextLimits();

    expect(
      limits.forMessages('claude-opus-5-5', '', '', {
        id: 'claude-opus-5-5',
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
      }),
    ).toBe(1_000_000 - 128_000);
  });

  it('uses a fixed limit when given one', (): void => {
    expect(new ContextLimits(500).forMessages('claude-opus-5-5', 'system', 'tools')).toBe(500);
  });
});
