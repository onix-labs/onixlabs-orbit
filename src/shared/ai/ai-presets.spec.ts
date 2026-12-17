import { describe, expect, it } from 'vitest';

import { AiPreset } from './ai-preset';
import type { AiPresetInfo } from './ai-preset-info';
import { aiPresets } from './ai-presets';

function preset(kind: AiPreset): AiPresetInfo | undefined {
  return aiPresets.find((info: AiPresetInfo): boolean => info.preset === kind);
}

describe('aiPresets', (): void => {
  it('offers the services’ current models, not retired or deprecated ones', (): void => {
    expect(preset(AiPreset.Anthropic)?.models).toEqual(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']);
    expect(preset(AiPreset.OpenAi)?.defaultModel).toBe('gpt-6.2-sol');
    expect(preset(AiPreset.Gemini)?.models.some((model: string): boolean => model.startsWith('gemini-2.5'))).toBe(
      false,
    );
    expect(preset(AiPreset.Gemini)?.defaultModel).toBe('gemini-4-hydrogen');
    expect(preset(AiPreset.Xai)?.defaultModel).toBe('grok-4.7');
    expect(preset(AiPreset.DeepSeek)?.models).not.toContain('deepseek-chat');
  });

  it('uses the base addresses the services document', (): void => {
    expect(preset(AiPreset.DeepSeek)?.baseUrl).toBe('https://api.deepseek.com');
    expect(preset(AiPreset.Gemini)?.baseUrl).toBe('https://generativelanguage.googleapis.com/v1beta/openai');
    expect(preset(AiPreset.Xai)?.baseUrl).toBe('https://api.x.ai/v1');
  });

  it('defaults every preset to a model it offers', (): void => {
    for (const info of aiPresets) {
      if (info.models.length > 0) {
        expect(info.models).toContain(info.defaultModel);
      }
    }
  });
});
