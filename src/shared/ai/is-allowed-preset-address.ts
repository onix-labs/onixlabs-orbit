import { AiPreset } from './ai-preset';
import { findAiPreset } from './find-ai-preset';
import { isSameAiServer } from './is-same-ai-server';

// Presets whose address is the user's own choice: a server on this computer or their network.
const openPresets: ReadonlySet<AiPreset> = new Set<AiPreset>([AiPreset.Ollama, AiPreset.Custom]);

/**
 * Whether a connection made from a preset may use an address. A named service (Anthropic, OpenAI
 * and the like) keeps to its official server, so its key can never be pointed anywhere else; a
 * server of the user's own goes through Ollama or Custom.
 * @param preset The connection's preset.
 * @param baseUrl The address.
 * @returns Returns `true` when the address suits the preset.
 */
export function isAllowedPresetAddress(preset: AiPreset, baseUrl: string): boolean {
  return openPresets.has(preset) || isSameAiServer(findAiPreset(preset).baseUrl, baseUrl);
}
