import { Injectable } from '@angular/core';
import { classifyMailLink } from '@shared/mail/classify-mail-link';
import { MailLinkKind } from '@shared/mail/mail-link-kind';
import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';

import type { SanitizedMail } from './sanitized-mail';

const config: Config = {
  WHOLE_DOCUMENT: true,
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: [
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'optgroup',
    'fieldset',
    'iframe',
    'frame',
    'frameset',
    'object',
    'embed',
    'applet',
    'portal',
    'link',
    'meta',
    'base',
    'script',
    'noscript',
    'audio',
    'video',
    'source',
    'track',
    'dialog',
    'template',
    'title',
  ],
  FORBID_ATTR: ['srcset', 'ping', 'action', 'formaction', 'autofocus', 'target'],
};

const xlinkNamespace: string = 'http://www.w3.org/1999/xlink';

function isTrackingPixel(element: Element): boolean {
  const width: number = Number(element.getAttribute('width') ?? Number.NaN);
  const height: number = Number(element.getAttribute('height') ?? Number.NaN);
  const style: string = (element.getAttribute('style') ?? '').replace(/\s/g, '').toLowerCase();
  return (width <= 1 && height <= 1) || style.includes('display:none') || style.includes('visibility:hidden');
}

/**
 * Makes mail HTML safe to show. DOMPurify removes scripts, event handlers, `javascript:` links and
 * dangerous elements; then links lose their `href` (the frame can never navigate: a click opens the
 * link in Orbit's browser instead) and remote pictures and tracking pixels are held back until the
 * user allows them. The parsing happens in an inert document, never in Orbit's own page.
 */
@Injectable({ providedIn: 'root' })
export class MailHtmlSanitizer {
  // DOMPurify parses with the page's own DOMParser into an inert document: nothing in it runs or
  // loads, and it is never attached to Orbit's page.
  private readonly purify: DOMPurify = createDOMPurify(globalThis);

  /**
   * @param html The message's HTML, as the sender wrote it.
   * @param allowRemoteImages Whether remote pictures may load.
   * @returns Returns the safe HTML and what was held back.
   */
  public sanitize(html: string, allowRemoteImages: boolean): SanitizedMail {
    const root: Node = this.purify.sanitize(html, { ...config, RETURN_DOM: true });
    if (!(root instanceof Element)) {
      return { body: '', styles: '', blockedImages: 0 };
    }
    const styles: Array<string> = [];
    for (const style of Array.from(root.querySelectorAll('style'))) {
      styles.push(style.textContent);
      style.remove();
    }
    this.rewriteLinks(root);
    const blockedImages: number = this.holdBackImages(root, allowRemoteImages);
    const body: Element = root.querySelector('body') ?? root;
    return { body: body.innerHTML, styles: styles.join('\n'), blockedImages };
  }

  private rewriteLinks(root: Element): void {
    // Image-map areas and SVG links are links too; SVG may also give the address as xlink:href.
    for (const anchor of Array.from(root.querySelectorAll('a, area'))) {
      const href: string = (anchor.getAttribute('href') ?? anchor.getAttributeNS(xlinkNamespace, 'href') ?? '').trim();
      anchor.removeAttribute('href');
      anchor.removeAttributeNS(xlinkNamespace, 'href');
      anchor.removeAttribute('rel');
      if (href !== '' && classifyMailLink(href) !== MailLinkKind.Blocked) {
        anchor.setAttribute('data-orbit-href', href);
        // The real destination, shown on hover, so a link whose text names another site gives itself away.
        anchor.setAttribute('title', href);
        anchor.setAttribute('role', 'link');
        anchor.setAttribute('tabindex', '0');
      }
    }
  }

  private holdBackImages(root: Element, allowRemoteImages: boolean): number {
    let blocked: number = 0;
    for (const element of Array.from(root.querySelectorAll('[src]'))) {
      const source: string = (element.getAttribute('src') ?? '').trim();
      if (/^data:image\//i.test(source)) {
        continue;
      }
      const remote: boolean = /^https?:/i.test(source);
      if (!remote || !allowRemoteImages || isTrackingPixel(element)) {
        element.removeAttribute('src');
        element.setAttribute('data-orbit-held', '');
        if (remote && !allowRemoteImages) {
          blocked++;
        }
      }
    }
    for (const element of Array.from(root.querySelectorAll('[background]'))) {
      if (!allowRemoteImages) {
        element.removeAttribute('background');
        blocked++;
      }
    }
    return blocked;
  }
}
