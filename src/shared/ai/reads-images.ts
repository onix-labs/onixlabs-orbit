import { AiPreset } from './ai-preset';

// Every current model of these services reads pictures. DeepSeek's API reads only text, and with
// Ollama or another service it depends on the model, which Orbit can't tell; sending a picture to a
// model that can't see it would get an answer that pretends to, so those are refused instead.
const presetsThatReadImages: ReadonlySet<AiPreset> = new Set<AiPreset>([
  AiPreset.Anthropic,
  AiPreset.OpenAi,
  AiPreset.Gemini,
  AiPreset.Xai,
]);

/**
 * Whether pictures can be sent to a service.
 * @param preset The service.
 * @returns Returns `true` when its models read pictures.
 */
export function readsImages(preset: AiPreset): boolean {
  return presetsThatReadImages.has(preset);
}
