import { describe, expect, it } from 'vitest';

import { AiPreset } from './ai-preset';
import { isAllowedPresetAddress } from './is-allowed-preset-address';

describe('isAllowedPresetAddress', (): void => {
  it('keeps a named service to its official server', (): void => {
    expect(isAllowedPresetAddress(AiPreset.OpenAi, 'https://api.openai.com/v1')).toBe(true);
    expect(isAllowedPresetAddress(AiPreset.Anthropic, 'https://api.anthropic.com')).toBe(true);
    expect(isAllowedPresetAddress(AiPreset.Anthropic, 'https://attacker.example')).toBe(false);
    expect(isAllowedPresetAddress(AiPreset.OpenAi, 'https://192.168.1.10/v1')).toBe(false);
  });

  it('lets Ollama and Custom use any address', (): void => {
    expect(isAllowedPresetAddress(AiPreset.Ollama, 'http://localhost:11434')).toBe(true);
    expect(isAllowedPresetAddress(AiPreset.Custom, 'https://192.168.1.10/v1')).toBe(true);
  });
});
