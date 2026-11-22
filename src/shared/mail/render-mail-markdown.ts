import { Marked, type Token, type Tokens } from 'marked';

import { escapeHtml } from './escape-html';

const safeLink: RegExp = /^(https?:|mailto:)/i;

const markdown: Marked = new Marked({
  async: false,
  gfm: true,
  breaks: true,
  // What the user types is text: any HTML in it is shown as written, never interpreted.
  renderer: {
    html: (token: Tokens.HTML | Tokens.Tag): string => escapeHtml(token.text),
  },
  walkTokens: (token: Token): void => {
    if ((token.type === 'link' || token.type === 'image') && 'href' in token && typeof token.href === 'string') {
      if (!safeLink.test(token.href)) {
        token.href = '';
      }
    }
  },
});

/**
 * Turns what the user wrote (plain text with basic markdown) into the HTML body that is sent. Raw
 * HTML is escaped and only web and mail links are kept.
 * @param text What the user wrote.
 * @returns Returns the HTML.
 */
export function renderMailMarkdown(text: string): string {
  const html: string | Promise<string> = markdown.parse(text, { async: false });
  return typeof html === 'string' ? html : '';
}
