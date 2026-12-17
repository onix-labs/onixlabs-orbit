import { Injectable } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { classifyMailLink } from '@shared/mail/classify-mail-link';
import { escapeHtml } from '@shared/mail/escape-html';
import { MailLinkKind } from '@shared/mail/mail-link-kind';
import { parseMailtoUrl } from '@shared/web/parse-mailto-url';
import { safeMailtoUrl } from '@shared/web/safe-mailto-url';
import createDOMPurify, { type DOMPurify, type UponSanitizeAttributeHookEvent } from 'dompurify';
import { Marked, type Tokens } from 'marked';

import { untrustedHtmlRules } from '../../../shared/html/untrusted-html-rules';
import { highlightCode } from './highlight-code';

// Text that reads as a web address: `https://…`, `www.…` or a bare `name.tld/…`.
const looksLikeAddress: RegExp = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?([/?#]\S*)?$/i;

// Text that reads as an email address.
const looksLikeEmail: RegExp = /^[^\s@]+@[^\s@]+$/;

// The only classes an answer keeps are the ones its rendering adds itself.
function isOwnClass(name: string): boolean {
  return /^(tok-[a-z]+|language-[\w-]+)$/.test(name);
}

function hostOf(address: string): string | undefined {
  try {
    return new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

/**
 * Turns an AI answer's Markdown into HTML that is safe to show. An answer can repeat what it read
 * in an email or on a web page, so it is treated like a message: HTML in it is shown as text, it
 * goes through the same DOMPurify rules as mail, links lose their address (a click opens a tab in
 * Orbit's browser, or for an email address a new message in Orbit's mail), a link whose words name a different site says where it really goes, and no
 * picture is ever loaded: each becomes a link to it.
 */
@Injectable({ providedIn: 'root' })
export class AnswerHtml {
  private readonly purify: DOMPurify = createDOMPurify(globalThis);
  private readonly markdown: Marked = new Marked({
    async: false,
    gfm: true,
    breaks: false,
    renderer: {
      html: (token: Tokens.HTML | Tokens.Tag): string => escapeHtml(token.text),
      image: ({ href, text }: Tokens.Image): string =>
        `<a href="${escapeHtml(href)}">${escapeHtml(text === '' ? 'Picture' : `Picture: ${text}`)}</a>`,
      code: ({ text, lang }: Tokens.Code): string => {
        const language: string = /^[\w-]+/.exec(lang ?? '')?.[0] ?? '';
        const label: string = language === '' ? '' : ` class="language-${language}"`;
        return `<pre><code${label}>${highlightCode(text, language)}</code></pre>`;
      },
    },
  });

  public constructor(private readonly sanitizer: DomSanitizer) {
    this.purify.addHook('uponSanitizeAttribute', (_node: Element, data: UponSanitizeAttributeHookEvent): void => {
      if (data.attrName === 'class') {
        data.attrValue = data.attrValue.split(/\s+/).filter(isOwnClass).join(' ');
        data.keepAttr = data.attrValue !== '';
      }
    });
  }

  public render(text: string): SafeHtml {
    // Only after DOMPurify and the rewriting below; Angular's own sanitizer would strip the copy
    // buttons and link data.
    return this.sanitizer.bypassSecurityTrustHtml(this.toHtml(text));
  }

  /**
   * @param text The answer, in Markdown.
   * @returns Returns the safe HTML.
   */
  public toHtml(text: string): string {
    const parsed: string | Promise<string> = this.markdown.parse(text, { async: false });
    const root: Node = this.purify.sanitize(typeof parsed === 'string' ? parsed : '', {
      ...untrustedHtmlRules,
      FORBID_ATTR: [...(untrustedHtmlRules.FORBID_ATTR ?? []), 'style', 'id'],
      RETURN_DOM: true,
    });
    if (!(root instanceof Element)) {
      return '';
    }
    this.dropPictures(root);
    this.rewriteLinks(root);
    this.addCopyButtons(root);
    return root.innerHTML;
  }

  // Nothing is fetched from the internet when an answer is shown.
  private dropPictures(root: Element): void {
    for (const element of Array.from(root.querySelectorAll('img, picture, image, svg, math'))) {
      element.remove();
    }
    for (const element of Array.from(root.querySelectorAll('[src], [background], [poster]'))) {
      element.removeAttribute('src');
      element.removeAttribute('background');
      element.removeAttribute('poster');
    }
  }

  private rewriteLinks(root: Element): void {
    for (const anchor of Array.from(root.querySelectorAll('a'))) {
      const href: string = (anchor.getAttribute('href') ?? '').trim();
      for (const name of Array.from(anchor.getAttributeNames())) {
        anchor.removeAttribute(name);
      }
      const kind: MailLinkKind = href === '' ? MailLinkKind.Blocked : classifyMailLink(href);
      const mailto: string | undefined = kind === MailLinkKind.Mail ? safeMailtoUrl(href) : undefined;
      if (kind === MailLinkKind.Web) {
        this.keepWebLink(anchor, href);
      } else if (mailto !== undefined) {
        this.keepMailLink(anchor, mailto);
      } else {
        anchor.className = 'answer-link--plain';
      }
    }
  }

  private keepWebLink(anchor: HTMLAnchorElement, href: string): void {
    anchor.setAttribute('data-orbit-href', href);
    anchor.setAttribute('title', href);
    anchor.setAttribute('role', 'link');
    anchor.setAttribute('tabindex', '0');
    const words: string = anchor.textContent.trim();
    const named: string | undefined = looksLikeAddress.test(words) ? hostOf(words) : undefined;
    const real: string | undefined = hostOf(href);
    if (named !== undefined && real !== undefined && named.toLowerCase() !== real.toLowerCase()) {
      this.warn(anchor, `goes to ${real}`);
    }
  }

  // An email link starts a message in Orbit's mail; only what such a link may set is kept (no blind
  // copies), and one whose words name another address says who it really writes to.
  private keepMailLink(anchor: HTMLAnchorElement, mailto: string): void {
    const to: string = parseMailtoUrl(mailto)?.to ?? '';
    anchor.setAttribute('data-orbit-mailto', mailto);
    anchor.setAttribute('title', to === '' ? 'New message' : `New message to ${to}`);
    anchor.setAttribute('role', 'link');
    anchor.setAttribute('tabindex', '0');
    const words: string = anchor.textContent.trim().replace(/^mailto:/i, '');
    if (looksLikeEmail.test(words) && words.toLowerCase() !== to.toLowerCase()) {
      this.warn(anchor, to === '' ? 'writes to no one' : `writes to ${to}`);
    }
  }

  private warn(anchor: HTMLAnchorElement, destination: string): void {
    anchor.setAttribute('data-disguised', '');
    const warning: HTMLElement = anchor.ownerDocument.createElement('span');
    warning.className = 'answer-link__real';
    warning.setAttribute('data-testid', 'link-real-destination');
    warning.textContent = ` (${destination})`;
    anchor.after(warning);
  }

  private addCopyButtons(root: Element): void {
    const owner: Document = root.ownerDocument;
    for (const [index, pre] of Array.from(root.querySelectorAll('pre')).entries()) {
      const block: HTMLElement = owner.createElement('div');
      block.className = 'answer-code';
      const bar: HTMLElement = owner.createElement('div');
      bar.className = 'answer-code__bar';
      const language: string = /language-([\w-]+)/.exec(pre.querySelector('code')?.className ?? '')?.[1] ?? 'Code';
      const label: HTMLElement = owner.createElement('span');
      label.textContent = language;
      const copy: HTMLElement = owner.createElement('button');
      copy.setAttribute('type', 'button');
      copy.className = 'answer-code__copy';
      copy.setAttribute('data-copy-code', String(index));
      copy.setAttribute('data-testid', 'copy-code');
      copy.textContent = 'Copy';
      bar.append(label, copy);
      pre.replaceWith(block);
      block.append(bar, pre);
    }
  }
}
