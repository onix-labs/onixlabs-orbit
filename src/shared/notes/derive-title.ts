const headingPattern: RegExp = /^ {0,3}#{1,6}[ \t]+(.+?)[ \t#]*$/;
const maximumLength: number = 120;

/**
 * The title to show for a note: the one typed, else the first heading, else the first line with
 * its Markdown removed, else "Untitled".
 * @param customTitle The title as typed, possibly empty.
 * @param body The Markdown source.
 * @returns Returns the title.
 */
export function deriveTitle(customTitle: string, body: string): string {
  const typed: string = customTitle.trim();
  if (typed !== '') {
    return typed;
  }
  const lines: ReadonlyArray<string> = body.split('\n');
  for (const line of lines.slice(0, 200)) {
    const heading: RegExpExecArray | null = headingPattern.exec(line);
    if (heading?.[1] !== undefined) {
      return clip(stripInline(heading[1]));
    }
  }
  for (const line of lines) {
    if (/^(`{3,}|~{3,}|-{3,}|\*{3,}|_{3,})/.test(line.trim())) {
      continue;
    }
    const text: string = stripInline(line.replace(/^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?(?:\[[ xX]\]\s*)?/, ''));
    if (text !== '') {
      return clip(text);
    }
  }
  return 'Untitled';
}

function stripInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g,
      (_match: string, title: string, label: string | undefined): string => label ?? title,
    )
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]+/g, '')
    .trim();
}

function clip(text: string): string {
  return text.length > maximumLength ? `${text.slice(0, maximumLength - 1).trimEnd()}…` : text;
}
