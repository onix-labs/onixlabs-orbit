import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { ActionDefinition } from '../../actions/action-definition';
import type { ActionRegistry } from '../../actions/action-registry';
import type { PageTextReader } from '../page-text/page-text-reader';
import type { BrowserActionTarget } from './browser-action-target';
import type { ReadPageInput } from './read-page-input';
import { readPageInputSchema } from './read-page-input-schema';
import type { ReadPageResult } from './read-page-result';
import { readTabPage } from './read-tab-page';

/**
 * Reads a private window's page for a question asked from that window (Translate Page, or Ask with
 * the page attached). It is internal: Orbit runs it for the user's own question, and no agent can
 * list, see or call it, so private windows stay out of agents' reach.
 */
export class PrivatePageReading {
  public constructor(
    private readonly target: BrowserActionTarget,
    private readonly reader: PageTextReader,
  ) {}

  public register(registry: ActionRegistry): void {
    registry.registerInternal(this.readPage());
  }

  private readPage(): ActionDefinition<ReadPageInput, ReadPageResult> {
    return {
      name: 'browser.read-private-page',
      part: OrbitPartName.Browser,
      title: 'Read a private window’s page',
      description: 'Reads the visible text of a private window’s tab, for a question asked from that window.',
      effect: ActionEffect.Read,
      input: readPageInputSchema,
      run: async (input: ReadPageInput): Promise<ReadPageResult> => readTabPage(this.target, this.reader, input),
    };
  }
}
