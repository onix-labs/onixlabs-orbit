import { htmlToMarkdown } from '../html-to-markdown';
import type { MediaMarkdown } from './media-markdown';

const media: RegExp = /<en-media\b([^>]*?)\/?>(?:\s*<\/en-media>)?/gi;
const hashAttribute: RegExp = /\bhash\s*=\s*["']([0-9a-f]{32})["']/i;
const todo: RegExp = /<en-todo\b([^>]*?)\/?>(?:\s*<\/en-todo>)?/gi;
const encrypted: RegExp = /<en-crypt\b[^>]*>[\s\S]*?<\/en-crypt>/gi;
const placeholder: RegExp = /!\[[^\]]*\]\(enex-media:([0-9a-f]{32})\)/g;
const looseTask: RegExp = /^(\s*)(\[[ x]\] )/;
/** Evernote puts each checkbox in its own block; one list reads better than a task a paragraph. */
const gapBetweenTasks: RegExp = /^(\s*- \[[ x]\] .*)\n\n(?=\s*- \[[ x]\] )/gm;

/**
 * Turns a note's ENML (Evernote's XHTML) into Markdown as other imported HTML is turned, with
 * Evernote's own elements first: checkboxes become tasks, attached files are put where they
 * were (by `mediaFor`, given each one's MD5 hash), and encrypted text is left out with a word
 * saying so, as Orbit cannot decrypt it.
 * @param enml The note's ENML.
 * @param mediaFor The Markdown for an attached file, by its hash.
 * @returns Returns the Markdown.
 */
export function enmlToMarkdown(enml: string, mediaFor: MediaMarkdown): string {
  const html: string = enml
    .replace(encrypted, '<p><em>(Encrypted text left out: Orbit cannot decrypt it.)</em></p>')
    .replace(todo, (_whole: string, attributes: string): string =>
      /\bchecked\s*=\s*["']true["']/i.test(attributes) ? '<input type="checkbox" checked>' : '<input type="checkbox">',
    )
    .replace(media, (_whole: string, attributes: string): string => {
      const hash: string | undefined = hashAttribute.exec(attributes)?.[1]?.toLowerCase();
      return hash === undefined ? '' : `<img src="enex-media:${hash}">`;
    });
  return htmlToMarkdown(html)
    .replace(placeholder, (_whole: string, hash: string): string => mediaFor(hash))
    .split('\n')
    .map((line: string): string => line.replace(looseTask, '$1- $2'))
    .join('\n')
    .replace(gapBetweenTasks, '$1\n');
}
