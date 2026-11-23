import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { IncomingMailLinks } from './incoming-mail-links';
import { MailLinkComposer } from './mail-link-composer';

class RecordingComposer extends MailLinkComposer {
  public readonly started: Array<string> = [];

  public async compose(mailto: string): Promise<void> {
    this.started.push(mailto);
    return Promise.resolve();
  }
}

describe('IncomingMailLinks', (): void => {
  it('starts a message from an email link another app hands Orbit', async (): Promise<void> => {
    const composer: RecordingComposer = new RecordingComposer();
    const links: IncomingMailLinks = new IncomingMailLinks(composer, createSilentLogger());

    await expect(links.receive('mailto:ada@example.com?subject=Hello&cc=grace@example.com')).resolves.toBe(true);

    expect(composer.started).toEqual(['mailto:ada@example.com?subject=Hello&cc=grace@example.com']);
  });

  it('refuses a link that isn’t an email link, or is far too long', async (): Promise<void> => {
    const composer: RecordingComposer = new RecordingComposer();
    const links: IncomingMailLinks = new IncomingMailLinks(composer, createSilentLogger());

    await expect(links.receive('javascript:alert(1)')).resolves.toBe(false);
    await expect(links.receive(`mailto:ada@example.com?body=${'x'.repeat(20_000)}`)).resolves.toBe(false);

    expect(composer.started).toEqual([]);
  });
});
