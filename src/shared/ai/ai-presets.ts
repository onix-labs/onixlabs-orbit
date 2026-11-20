import { AiPreset } from './ai-preset';
import type { AiPresetInfo } from './ai-preset-info';
import { AiProviderKind } from './ai-provider-kind';

/**
 * The presets, in the order the settings page offers them. The model lists are starting points:
 * "Discover models" replaces them with what the service really offers.
 */
export const aiPresets: ReadonlyArray<AiPresetInfo> = [
  {
    preset: AiPreset.Anthropic,
    kind: AiProviderKind.Anthropic,
    label: 'Claude (Anthropic)',
    baseUrl: 'https://api.anthropic.com',
    needsKey: true,
    keyHint: 'Create a key at console.anthropic.com, under API keys.',
    models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
    defaultModel: 'claude-opus-5-5',
  },
  {
    preset: AiPreset.OpenAi,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'ChatGPT (OpenAI)',
    baseUrl: 'https://api.openai.com/v1',
    needsKey: true,
    keyHint: 'Create a key at platform.openai.com, under API keys.',
    models: ['gpt-4.1', 'gpt-4.1-mini'],
    defaultModel: 'gpt-4.1-mini',
  },
  {
    preset: AiPreset.Gemini,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'Gemini (Google)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    needsKey: true,
    keyHint: 'Create a key in Google AI Studio.',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    defaultModel: 'gemini-2.5-flash',
  },
  {
    preset: AiPreset.Xai,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'Grok (xAI)',
    baseUrl: 'https://api.x.ai/v1',
    needsKey: true,
    keyHint: 'Create a key at console.x.ai.',
    models: ['grok-4'],
    defaultModel: 'grok-4',
  },
  {
    preset: AiPreset.DeepSeek,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    needsKey: true,
    keyHint: 'Create a key at platform.deepseek.com.',
    models: ['deepseek-chat'],
    defaultModel: 'deepseek-chat',
  },
  {
    preset: AiPreset.Ollama,
    kind: AiProviderKind.Ollama,
    label: 'Ollama (this computer)',
    baseUrl: 'http://127.0.0.1:11434',
    needsKey: false,
    keyHint: 'No key: Ollama runs on this computer.',
    models: ['llama3.2:3b'],
    defaultModel: 'llama3.2:3b',
  },
  {
    preset: AiPreset.Custom,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'Other (OpenAI-compatible)',
    baseUrl: 'https://',
    needsKey: true,
    keyHint: 'The key the service gave you, if it needs one.',
    models: [],
    defaultModel: '',
  },
];
