// Characters that start emphasis, code, links, pictures, HTML, autolinks, tables or strikethrough
// wherever they are.
const inlineMarks: RegExp = /[\\`*_[\]<>|~!]/g;
// What makes a line a heading, list item, quote, rule or setext underline when it starts one.
const lineStarts: RegExp = /^(#|[-+=]|\d+[.)])/;

/**
 * Makes a page's text safe to put in a note's Markdown as text: every mark that could make a link,
 * a picture (which would load from the web), HTML, code or a heading is escaped with a backslash,
 * so the note shows exactly the words the page had and nothing of the page can run or load.
 * @param text One line of text, its whitespace already tidied.
 * @returns Returns the Markdown.
 */
export function escapeMarkdownText(text: string): string {
  const escaped: string = text.replace(inlineMarks, (mark: string): string => `\\${mark}`);
  return escaped.replace(lineStarts, (start: string): string =>
    /^\d/.test(start) ? `${start.slice(0, -1)}\\${start.slice(-1)}` : `\\${start}`,
  );
}
