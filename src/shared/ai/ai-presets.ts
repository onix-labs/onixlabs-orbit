import { AiPreset } from './ai-preset';
import type { AiPresetInfo } from './ai-preset-info';
import { AiProviderKind } from './ai-provider-kind';

/**
 * The presets, in the order the settings page offers them. The model lists are starting points:
 * "Discover models" replaces them with what the service really offers. They were checked against
 * each service's model list on 2026-12-17 (Gemini 2.5 is deprecated and Google suggests Gemini 4
 * Hydrogen or 3.5 Flash-Lite for new work, DeepSeek's chat and reasoner names are retired, and
 * OpenAI's current models call tools only through Responses). Sources are noted with the prices in
 * `src/main/ai/catalogue/model-catalogue.ts`.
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
    models: ['gpt-6.2-sol', 'gpt-6.3-astra', 'gpt-6.1-terra', 'gpt-6-luna'],
    defaultModel: 'gpt-6.2-sol',
  },
  {
    preset: AiPreset.Gemini,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'Gemini (Google)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    needsKey: true,
    keyHint: 'Create a key in Google AI Studio.',
    models: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
    defaultModel: 'gemini-4-hydrogen',
  },
  {
    preset: AiPreset.Xai,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'Grok (xAI)',
    baseUrl: 'https://api.x.ai/v1',
    needsKey: true,
    keyHint: 'Create a key at console.x.ai.',
    models: ['grok-4.7', 'grok-4.3'],
    defaultModel: 'grok-4.7',
  },
  {
    preset: AiPreset.DeepSeek,
    kind: AiProviderKind.OpenAiCompatible,
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    needsKey: true,
    keyHint: 'Create a key at platform.deepseek.com.',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
    defaultModel: 'deepseek-flash',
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
