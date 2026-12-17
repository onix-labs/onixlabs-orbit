import { AiPreset } from '@shared/ai/ai-preset';
import type { AiPresetInfo } from '@shared/ai/ai-preset-info';
import { aiPresets } from '@shared/ai/ai-presets';
import { describe, expect, it } from 'vitest';

import { findListedPrice } from './find-listed-price';
import type { ListedModelPrice } from './listed-model-price';
import { modelCatalogue } from './model-catalogue';

// Ollama's models run on this computer and cost nothing; Custom suggests none.
const pricedPresets: ReadonlyArray<AiPresetInfo> = aiPresets.filter(
  (info: AiPresetInfo): boolean => info.preset !== AiPreset.Ollama && info.preset !== AiPreset.Custom,
);

describe('modelCatalogue', (): void => {
  it('has an entry, priced or deliberately unknown, for every model a preset suggests', (): void => {
    for (const info of pricedPresets) {
      for (const model of info.models) {
        expect(
          modelCatalogue.prices.some((listed: ListedModelPrice): boolean => listed.model === model),
          `${model} (${info.label}) is missing from the price list`,
        ).toBe(true);
      }
    }
  });

  it('has a known price for every model a preset suggests', (): void => {
    for (const info of pricedPresets) {
      for (const model of info.models) {
        expect(findListedPrice(model)?.price, `${model} (${info.label}) has no price`).toBeDefined();
      }
    }
  });

  it('lists each model once, with a check date for every known price', (): void => {
    const names: ReadonlyArray<string> = modelCatalogue.prices.map((listed: ListedModelPrice): string => listed.model);

    expect(new Set<string>(names).size).toBe(names.length);
    for (const listed of modelCatalogue.prices) {
      expect(listed.price === undefined || /^\d{4}-\d{2}$/.test(listed.checkedOn ?? '')).toBe(true);
    }
  });
});

describe('findListedPrice', (): void => {
  it('finds a model by its name', (): void => {
    expect(findListedPrice('claude-opus-5-5')?.price).toEqual({ inputPerMillion: 4, outputPerMillion: 20 });
  });

  it('uses the longest listed name a dated name starts with', (): void => {
    expect(findListedPrice('gpt-4.1-mini-2025-04-14')?.model).toBe('gpt-4.1-mini');
  });

  it('prices a newer model by its own entry, not an older one its name starts with', (): void => {
    expect(findListedPrice('claude-fable-5-2')?.price).toEqual({ inputPerMillion: 8, outputPerMillion: 40 });
    expect(findListedPrice('gemini-2.5-flash-lite')?.price).toEqual({ inputPerMillion: 0.1, outputPerMillion: 0.4 });
  });

  it('prices DeepSeek’s retired Flash name as Flash, as DeepSeek bills it', (): void => {
    expect(findListedPrice('deepseek-v4-flash-vision-exp')?.price).toEqual(findListedPrice('deepseek-flash')?.price);
  });

  it('knows nothing of other models', (): void => {
    expect(findListedPrice('my-own-model')).toBeUndefined();
  });
});
