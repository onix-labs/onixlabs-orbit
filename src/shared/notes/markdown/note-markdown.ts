import { Marked, type Tokens, type TokenizerAndRendererExtension } from 'marked';

import { isAttachmentId } from '../is-attachment-id';
import { attachmentScheme } from './attachment-scheme';
import { escapeHtml } from './escape-html';
import type { NoteHtmlOptions } from './note-html-options';
import type { WikiLinkToken } from './wiki-link-token';

const wikiLinkPattern: RegExp = /^\[\[([^[\]\n|]+)(?:\|([^[\]\n]+))?\]\]/;
const safeHref: RegExp = /^(https?:|mailto:|#)/i;
/** A transparent pixel, shown until an attachment has loaded. */
const placeholderImage: string = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Renders a note's Markdown to HTML, the same way for the editor's preview and for export:
 *
 * - `[[Title]]` becomes `<a class="wiki-link" data-note-link="Title">`, opened by the window.
 * - Checklist boxes carry `data-task-index`, their place among the note's boxes, so a click can
 *   tick the right line of the source (see `toggleTask`).
 * - `attachment:<id>` images are resolved through the options; other images must be `https:` or
 *   `data:` to show.
 * - Links that are not `http(s)`, `mailto` or in-page lose their address, so a note can never
 *   carry a `javascript:` link.
 * - HTML in the note is escaped unless the caller sanitizes the result.
 */
export class NoteMarkdown {
  public toHtml(body: string, options: NoteHtmlOptions): string {
    let taskIndex: number = 0;
    const marked: Marked = new Marked({
      gfm: true,
      breaks: false,
      extensions: [this.wikiLinks()],
      renderer: {
        html: ({ text }: Tokens.HTML | Tokens.Tag): string => (options.allowHtml ? text : escapeHtml(text)),
        checkbox: ({ checked }: Tokens.Checkbox): string =>
          `<input type="checkbox" data-task-index="${String(taskIndex++)}"${checked ? ' checked' : ''}> `,
        link: (token: Tokens.Link): string => this.link(token, marked),
        image: ({ href, title, text }: Tokens.Image): string => this.image(href, title, text, options),
      },
    });
    return marked.parse(body, { async: false });
  }

  private wikiLinks(): TokenizerAndRendererExtension {
    return {
      name: 'wikiLink',
      level: 'inline',
      start: (source: string): number | undefined => {
        const at: number = source.indexOf('[[');
        return at < 0 ? undefined : at;
      },
      tokenizer: (source: string): WikiLinkToken | undefined => {
        const match: RegExpExecArray | null = wikiLinkPattern.exec(source);
        const title: string | undefined = match?.[1]?.trim();
        if (match === null || title === undefined || title === '') {
          return undefined;
        }
        return { type: 'wikiLink', raw: match[0], title, label: match[2]?.trim() ?? title };
      },
      renderer: (token: Tokens.Generic): string => {
        const title: string = typeof token['title'] === 'string' ? token['title'] : '';
        const label: string = typeof token['label'] === 'string' ? token['label'] : title;
        return `<a class="wiki-link" href="#" data-note-link="${escapeHtml(title)}">${escapeHtml(label)}</a>`;
      },
    };
  }

  private link(token: Tokens.Link, marked: Marked): string {
    const text: string = marked.Parser.parseInline(token.tokens);
    const href: string = token.href.trim();
    if (!safeHref.test(href)) {
      return `<span class="unsafe-link">${text}</span>`;
    }
    const title: string =
      token.title === null || token.title === undefined ? '' : ` title="${escapeHtml(token.title)}"`;
    return `<a href="${escapeHtml(href)}"${title}>${text}</a>`;
  }

  private image(href: string, title: string | null, text: string, options: NoteHtmlOptions): string {
    const alt: string = escapeHtml(text);
    const caption: string = title === null ? '' : ` title="${escapeHtml(title)}"`;
    if (href.startsWith(attachmentScheme)) {
      const id: string = href.slice(attachmentScheme.length);
      if (!isAttachmentId(id)) {
        return `<span class="missing-image">${alt}</span>`;
      }
      const source: string = options.resolveAttachment(id) ?? placeholderImage;
      return `<img src="${escapeHtml(source)}" alt="${alt}"${caption} data-attachment-id="${id}">`;
    }
    if (/^(https:|data:image\/)/i.test(href)) {
      return `<img src="${escapeHtml(href)}" alt="${alt}"${caption}>`;
    }
    return `<span class="missing-image">${alt}</span>`;
  }
}
