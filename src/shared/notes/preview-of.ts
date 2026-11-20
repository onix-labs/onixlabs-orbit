import { plainTextOf } from './plain-text-of';

const previewLength: number = 180;

/**
 * The start of a note's text for a list, without its Markdown and without the line its title
 * came from.
 * @param title The note's title, as shown.
 * @param body The Markdown source.
 * @returns Returns up to 180 characters on one line.
 */
export function previewOf(title: string, body: string): string {
  const lines: Array<string> = plainTextOf(body)
    .split('\n')
    .filter((line: string): boolean => line !== '');
  if (lines[0] === title) {
    lines.shift();
  }
  const text: string = lines.join(' ').replace(/\s+/g, ' ').trim();
  return text.length > previewLength ? `${text.slice(0, previewLength - 1).trimEnd()}…` : text;
}
