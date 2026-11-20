import { AiModule } from '../ai/ai-module';
import { BrowserModule } from '../browser/browser-module';
import type { FeatureModule } from './feature-module';

/**
 * Every part's module, in start order. A part that uses another part's actions at start-up comes
 * after it.
 */
export function createFeatureModules(): ReadonlyArray<FeatureModule> {
  // The AI module stays last, so every part has registered its actions before agents are offered them.
  return [new BrowserModule(), new AiModule()];
}
