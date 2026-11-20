import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { classifyMailLink } from '@shared/mail/classify-mail-link';
import { MailLinkKind } from '@shared/mail/mail-link-kind';

import { AppPath } from '../../../app-path';
import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/**
 * Follows a link from a message. Links are untrusted: web pages open in a new tab of Orbit's own
 * browser (never inside the message), `mailto:` is the caller's to turn into a new message, and
 * anything else is refused.
 */
@Injectable({ providedIn: 'root' })
export class MailLinkOpener {
  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly toasts: PebbleToasts,
  ) {}

  /**
   * @param url The link's address.
   * @returns Returns what kind of link it was.
   */
  public async open(url: string): Promise<MailLinkKind> {
    const kind: MailLinkKind = classifyMailLink(url);
    if (kind === MailLinkKind.Web) {
      await this.bridge.browser.newTab({ input: url });
      await this.router.navigate(['/', AppPath.Browser]);
    } else if (kind === MailLinkKind.Blocked) {
      this.toasts.show('Orbit did not open that link: it is not a web address.', Intent.Warning);
    }
    return kind;
  }
}
