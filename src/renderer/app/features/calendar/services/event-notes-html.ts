import { Injectable } from '@angular/core';
import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';

import { untrustedHtmlRules } from '../../../shared/html/untrusted-html-rules';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Links an event's notes may keep: web pages and email addresses. */
const keptLink: RegExp = /^(https?:\/\/|mailto:)/i;

const config: Config = {
  ...untrustedHtmlRules,
  FORBID_TAGS: [...(untrustedHtmlRules.FORBID_TAGS ?? []), 'style'],
  FORBID_ATTR: [...(untrustedHtmlRules.FORBID_ATTR ?? []), 'style', 'id', 'class'],
};

/**
 * Makes an event's formatted notes safe to show and edit. Notes come from other people's
 * invitations and from Google and Outlook, and are pasted from anywhere, so they go through the
 * same DOMPurify rules as mail (no scripts, event handlers, `javascript:` links, frames, forms or
 * plug-ins) and then lose every picture (nothing is fetched from the internet), every style, and
 * every link that isn't to a web page or an email address. Parsing happens in an inert document.
 */
@Injectable({ providedIn: 'root' })
export class EventNotesHtml {
  private readonly purify: DOMPurify = createDOMPurify(globalThis);

  /**
   * @param html The notes as received, typed or pasted.
   * @returns Returns the safe HTML.
   */
  public sanitize(html: string): string {
    const root: Node = this.purify.sanitize(html, { ...config, RETURN_DOM: true });
    if (!(root instanceof Element)) {
      return '';
    }
    for (const element of Array.from(root.querySelectorAll('img, picture, image, svg, math'))) {
      element.remove();
    }
    for (const element of Array.from(root.querySelectorAll('[src], [background], [poster]'))) {
      element.removeAttribute('src');
      element.removeAttribute('background');
      element.removeAttribute('poster');
    }
    for (const anchor of Array.from(root.querySelectorAll('a'))) {
      const href: string = (anchor.getAttribute('href') ?? '').trim();
      for (const name of Array.from(anchor.getAttributeNames())) {
        anchor.removeAttribute(name);
      }
      if (keptLink.test(href)) {
        anchor.setAttribute('href', href);
      } else {
        anchor.replaceWith(...Array.from(anchor.childNodes));
      }
    }
    return root.innerHTML;
  }

  /**
   * Plain notes as HTML, a paragraph per line, for formatting to start from.
   * @param text The notes.
   * @returns Returns the HTML.
   */
  public fromText(text: string): string {
    return text
      .split('\n')
      .map((line: string): string => `<p>${line === '' ? '<br>' : escapeHtml(line)}</p>`)
      .join('');
  }
}
