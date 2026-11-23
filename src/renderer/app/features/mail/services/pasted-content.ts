import { htmlToMailMarkdown } from './html-to-mail-markdown';
import { mailEditorHtml } from './mail-editor-html';

/**
 * What a paste puts in the formatting editor. Pasted HTML (from a web page, another mail app) is
 * reduced to Markdown and drawn again from it, so only bold, italic, lists, quotes and web or mail
 * links come through: never a script, a style, a form, or a picture from somewhere else. Plain
 * text goes in as text, a line each.
 * @param document The editor's document.
 * @param html The clipboard's HTML, or `''`.
 * @param text The clipboard's plain text.
 * @returns Returns the content to insert.
 */
export function pastedContent(document: Document, html: string, text: string): DocumentFragment {
  const template: HTMLTemplateElement = document.createElement('template');
  if (html.trim() !== '') {
    const parsed: Document = new DOMParser().parseFromString(html, 'text/html');
    template.innerHTML = mailEditorHtml(htmlToMailMarkdown(parsed.body));
    return template.content;
  }
  const fragment: DocumentFragment = document.createDocumentFragment();
  text.split(/\r?\n/).forEach((line: string, index: number): void => {
    if (index > 0) {
      fragment.appendChild(document.createElement('br'));
    }
    fragment.appendChild(document.createTextNode(line));
  });
  return fragment;
}
