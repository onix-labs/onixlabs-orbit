import { parseMailtoUrl } from '@shared/mail/parse-mailto-url';
import { maximumMailtoLength } from '@shared/web/parse-mailto-url';

import type { AppLogger } from '../../logging/app-logger';
import type { MailLinkComposer } from './mail-link-composer';

/**
 * Email links other apps hand Orbit (with Orbit as the Mac's mail app). A link only ever starts a
 * message for the user to finish: it fills the addresses, subject and text, never sends, and never
 * attaches a file (`attach=` and the like are ignored). A link that isn't one, or is too long, is
 * refused.
 */
export class IncomingMailLinks {
  public constructor(
    private readonly composer: MailLinkComposer,
    private readonly logger: AppLogger,
  ) {}

  /**
   * @param url The link, as another app gave it (untrusted).
   * @returns Returns whether a message was started.
   */
  public async receive(url: string): Promise<boolean> {
    if (url.length > maximumMailtoLength || parseMailtoUrl(url) === undefined) {
      this.logger.warn('mail', 'Refused an email link from another app.');
      return false;
    }
    await this.composer.compose(url);
    return true;
  }
}
