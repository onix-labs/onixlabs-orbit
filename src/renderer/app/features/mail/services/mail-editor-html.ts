import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';

/** Only the formatting the editor offers, a link's address and the message's own pictures. */
const editorConfig: Config = {
  ALLOWED_TAGS: ['p', 'div', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'blockquote', 'a', 'img'],
  ALLOWED_ATTR: ['href', 'src', 'alt'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|cid:)/i,
};

const inlineSource: RegExp = /^cid:(staged-[0-9a-f]{32})@orbit$/;

/**
 * The HTML the formatting editor shows for a message's Markdown: rendered as the main process
 * renders it to send, then cleaned to the editor's own few tags. A picture shows only when it is
 * one the user added to this message, from its local copy; any other picture is taken out.
 * @param markdown The message as Markdown.
 * @param pictures The pictures added to the message: their staged ids, and where their copies show.
 * @returns Returns the HTML.
 */
export function mailEditorHtml(
  markdown: string,
  pictures: ReadonlyMap<string, string> = new Map<string, string>(),
): string {
  const purifier: DOMPurify = createDOMPurify(window);
  const template: HTMLTemplateElement = document.createElement('template');
  template.innerHTML = purifier.sanitize(renderMailMarkdown(markdown, [...pictures.keys()]), editorConfig);
  for (const image of Array.from(template.content.querySelectorAll('img'))) {
    const id: string | undefined = inlineSource.exec(image.getAttribute('src') ?? '')?.[1];
    const local: string | undefined = id === undefined ? undefined : pictures.get(id);
    if (id === undefined || local === undefined) {
      image.remove();
    } else {
      image.setAttribute('src', local);
      image.setAttribute('data-inline-id', id);
    }
  }
  // A message that starts with a blank line (one that ends with a signature) keeps an empty line
  // at the top to write in, which Markdown alone would drop.
  const room: string = /^\s*\n/.test(markdown) ? '<div><br></div>' : '';
  return room + template.innerHTML;
}
