import { describe, expect, it } from 'vitest';

import { AiPreset } from './ai-preset';
import { readsImages } from './reads-images';

describe('readsImages', (): void => {
  it('sends pictures to the services whose models all read them', (): void => {
    expect([AiPreset.Anthropic, AiPreset.OpenAi, AiPreset.Gemini, AiPreset.Xai].map(readsImages)).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it('refuses pictures for text-only services and those it cannot tell about', (): void => {
    expect([AiPreset.DeepSeek, AiPreset.Ollama, AiPreset.Custom].map(readsImages)).toEqual([false, false, false]);
  });
});
