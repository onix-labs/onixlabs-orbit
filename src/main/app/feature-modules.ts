import { BrowserModule } from '../browser/browser-module';
import { DownloadsModule } from '../downloads/downloads-module';
import { DockModule } from '../dock/dock-module';
import type { FeatureModule } from './feature-module';

/**
 * Every part's module, in start order. A part that uses another part's actions at start-up comes
 * after it.
 */
export function createFeatureModules(): ReadonlyArray<FeatureModule> {
  return [new BrowserModule(), new DockModule(), new DownloadsModule()];
}
