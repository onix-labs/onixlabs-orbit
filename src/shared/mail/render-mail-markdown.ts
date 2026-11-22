import { Marked, type Token, type Tokens } from 'marked';

import { escapeHtml } from './escape-html';
import { inlineImageContentId } from './inline-image-content-id';

const safeLink: RegExp = /^(https?:|mailto:)/i;
const inlineImage: RegExp = /^cid:(staged-[0-9a-f]{32})$/;

/**
 * Turns what the user wrote (plain text with basic markdown) into the HTML body that is sent. Raw
 * HTML is escaped and only web and mail links are kept. The only pictures are the message's own,
 * `![name](cid:<staged id>)` for an id it carries, pointing at its part by Content-ID; a picture
 * from anywhere else is dropped, so a message can never carry a tracking pixel.
 * @param text What the user wrote.
 * @param inlineIds The ids of the pictures the message carries.
 * @returns Returns the HTML.
 */
export function renderMailMarkdown(text: string, inlineIds: ReadonlyArray<string> = []): string {
  const markdown: Marked = new Marked({
    async: false,
    gfm: true,
    breaks: true,
    renderer: {
      // What the user types is text: any HTML in it is shown as written, never interpreted.
      html: (token: Tokens.HTML | Tokens.Tag): string => escapeHtml(token.text),
      image: ({ href, text: alt }: Tokens.Image): string => {
        const id: string | undefined = inlineImage.exec(href)?.[1];
        return id === undefined || !inlineIds.includes(id)
          ? ''
          : `<img src="cid:${inlineImageContentId(id)}" alt="${escapeHtml(alt)}">`;
      },
    },
    walkTokens: (token: Token): void => {
      if (token.type === 'link' && 'href' in token && typeof token.href === 'string' && !safeLink.test(token.href)) {
        token.href = '';
      }
    },
  });
  const html: string | Promise<string> = markdown.parse(text, { async: false });
  return typeof html === 'string' ? html : '';
}
