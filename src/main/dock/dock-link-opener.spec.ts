import { describe, expect, it } from 'vitest';

import { ActionRegistry } from '../actions/action-registry';
import { LinkShower, LinkShowing } from '../browser/actions/link-showing';
import { ExternalOpener } from '../security/external-opener';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { createSilentLogger } from '../testing/create-silent-logger';
import { DockLinkOpener } from './dock-link-opener';

class RecordingShower extends LinkShower {
  public readonly shown: Array<string> = [];

  public async show(url: string): Promise<void> {
    this.shown.push(url);
    return Promise.resolve();
  }
}

class RecordingOpener extends ExternalOpener {
  public readonly opened: Array<string> = [];

  public async open(url: string): Promise<void> {
    this.opened.push(url);
    return Promise.resolve();
  }
}

describe('DockLinkOpener', (): void => {
  it('opens a docked app’s link in the browser and shows it, not in the default browser', async (): Promise<void> => {
    const registry: ActionRegistry = new ActionRegistry();
    const shower: RecordingShower = new RecordingShower();
    new LinkShowing(shower).register(registry);
    const external: RecordingOpener = new RecordingOpener();
    const opener: DockLinkOpener = new DockLinkOpener(
      registry,
      new ExternalUrlPolicy(),
      external,
      createSilentLogger(),
    );

    await opener.open('https://news.example/story');

    expect(shower.shown).toEqual(['https://news.example/story']);
    expect(external.opened).toEqual([]);
  });

  it('keeps the action out of agents’ reach', (): void => {
    const registry: ActionRegistry = new ActionRegistry();
    new LinkShowing(new RecordingShower()).register(registry);

    expect(registry.get('browser.show-link')).toBeUndefined();
    expect(registry.list().map((action: { readonly name: string }): string => action.name)).not.toContain(
      'browser.show-link',
    );
  });

  it('falls back to the default browser when Orbit’s browser isn’t there', async (): Promise<void> => {
    const external: RecordingOpener = new RecordingOpener();
    const opener: DockLinkOpener = new DockLinkOpener(
      new ActionRegistry(),
      new ExternalUrlPolicy(),
      external,
      createSilentLogger(),
    );

    await opener.open('https://news.example/story');

    expect(external.opened).toEqual(['https://news.example/story']);
  });
});
