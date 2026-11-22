const safeHref: RegExp = /^(https?:|mailto:)/i;
/** Marks where a div's line starts or ends, until runs of them are folded into one line break. */
const lineBreak: string = '\u2028';

// Characters Markdown would read as formatting, so what the user typed shows as typed.
function escapeText(text: string): string {
  return text.replace(/[\\`*_[\]<>]/g, (character: string): string => `\\${character}`);
}

// A line that would start a heading, list or quote when it shouldn't.
function escapeLineStart(line: string): string {
  // A line of only dashes or equals signs would turn the line above it into a heading.
  if (/^\s*(-+|=+)\s*$/.test(line)) {
    return line.replace(/^(\s*)/, '$1\\');
  }
  return line.replace(/^(\s*)([#>+-]|\d+\.)(?=\s|$)/, (_match: string, space: string, mark: string): string =>
    mark.endsWith('.') ? `${space}${mark.slice(0, -1)}\\.` : `${space}\\${mark}`,
  );
}

function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeLineStart(escapeText((node.textContent ?? '').replace(/\u00a0/g, ' ')));
  }
  if (!(node instanceof Element)) {
    return '';
  }
  const inner: string = children(node);
  switch (node.tagName) {
    case 'B':
    case 'STRONG':
      return wrap(inner, '**');
    case 'I':
    case 'EM':
      return wrap(inner, '*');
    case 'BR':
      return '\n';
    case 'A': {
      const href: string = node.getAttribute('href') ?? '';
      return safeHref.test(href) ? `[${inner}](${href.replace(/[()\s]/g, encodeURIComponent)})` : inner;
    }
    case 'IMG': {
      // Only a picture the user added to this message, by its staged id.
      const id: string = node.getAttribute('data-inline-id') ?? '';
      const alt: string = (node.getAttribute('alt') ?? 'picture').replace(/[[\]\\]/g, '');
      return /^staged-[0-9a-f]{32}$/.test(id) ? `![${alt}](cid:${id})` : '';
    }
    case 'SCRIPT':
    case 'STYLE':
      return '';
    default:
      return isBlock(node) ? block(node) : inner;
  }
}

// Markdown's emphasis must hug its text, so spaces at either end stay outside the marks.
function wrap(inner: string, mark: string): string {
  const text: string = inner.trim();
  if (text === '') {
    return inner;
  }
  const before: string = inner.slice(0, inner.indexOf(text));
  const after: string = inner.slice(inner.indexOf(text) + text.length);
  return `${before}${mark}${text}${mark}${after}`;
}

function children(node: Node): string {
  return Array.from(node.childNodes, inline).join('');
}

function isBlock(element: Element): boolean {
  return ['P', 'DIV', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(element.tagName);
}

function lines(text: string): ReadonlyArray<string> {
  return text.replace(/\n{3,}/g, '\n\n').split('\n');
}

function list(element: Element, isNumbered: boolean): string {
  const items: ReadonlyArray<Element> = Array.from(element.children).filter(
    (child: Element): boolean => child.tagName === 'LI',
  );
  return `\n\n${items
    .map((item: Element, index: number): string => {
      const marker: string = isNumbered ? `${String(index + 1)}.` : '-';
      const [first = '', ...rest] = lines(block(item).trim());
      return [`${marker} ${first}`, ...rest.map((line: string): string => `   ${line}`)].join('\n');
    })
    .join('\n')}\n\n`;
}

function block(element: Element): string {
  switch (element.tagName) {
    case 'UL':
      return list(element, false);
    case 'OL':
      return list(element, true);
    case 'BLOCKQUOTE': {
      const quoted: string = blocks(element).trim();
      return `\n\n${lines(quoted)
        .map((line: string): string => (line === '' ? '>' : `> ${line}`))
        .join('\n')}\n\n`;
    }
    case 'P':
      return `\n\n${blocks(element)}\n\n`;
    // Chromium makes a <div> for each new line typed, so a div is a line rather than a paragraph.
    case 'DIV':
      return `${lineBreak}${blocks(element)}${lineBreak}`;
    default:
      return blocks(element);
  }
}

function blocks(node: Node): string {
  return children(node);
}

/**
 * Turns what the formatting editor holds into the Markdown that is sent (and that the main process
 * renders to HTML, escaping any HTML in it). Only bold, italic, lists, quotes, line breaks and web
 * or mail links survive; everything else becomes its text, so no markup, script or remote picture
 * pasted into the editor can reach a message.
 * @param root The editor's element, or a fragment of pasted HTML.
 * @returns Returns the Markdown.
 */
export function htmlToMailMarkdown(root: Node): string {
  // Line breaks either side of a div fold into one, so two divs are two lines, not two paragraphs.
  const text: string = blocks(root).replace(
    /(\n*)\u2028+(\n*)/g,
    (_match: string, before: string, after: string): string => (before.length + after.length > 1 ? '\n\n' : '\n'),
  );
  return lines(text)
    .map((line: string): string => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
