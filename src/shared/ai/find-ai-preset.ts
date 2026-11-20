import type { AiPreset } from './ai-preset';
import type { AiPresetInfo } from './ai-preset-info';
import { aiPresets } from './ai-presets';

/**
 * Finds a preset's set-up.
 * @param preset The preset.
 * @returns Returns its set-up; every preset has one.
 */
export function findAiPreset(preset: AiPreset): AiPresetInfo {
  const found: AiPresetInfo | undefined = aiPresets.find((info: AiPresetInfo): boolean => info.preset === preset);
  if (found === undefined) {
    throw new Error(`${preset} is not a known preset.`);
  }
  return found;
}
