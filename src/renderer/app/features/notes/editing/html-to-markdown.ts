/** Elements dropped with everything inside them: nothing in them is the reader's text. */
const dropped: ReadonlySet<string> = new Set<string>([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'noscript',
  'template',
  'head',
  'title',
  'meta',
  'link',
  'base',
  'svg',
  'math',
  'canvas',
  'video',
  'audio',
  'source',
  'track',
  'img',
  'picture',
  'input',
  'button',
  'select',
  'textarea',
  'form',
]);

const blocks: ReadonlySet<string> = new Set<string>([
  'address',
  'article',
  'aside',
  'body',
  'center',
  'dd',
  'details',
  'dialog',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'header',
  'html',
  'main',
  'nav',
  'p',
  'section',
  'summary',
]);

/** Tags worth converting; HTML with none of them is pasted as its plain text instead. */
const formatting: RegExp = /<(a|b|strong|em|i|s|del|strike|code|pre|h[1-6]|ul|ol|li|table|blockquote|hr)\b/i;
const safeHref: RegExp = /^(https?:|mailto:)/i;
/** Stands for a `<br>` until whitespace has been tidied, then becomes a Markdown hard break. */
const lineBreak: string = '\uE000';

/**
 * Whether pasted HTML carries formatting worth keeping, rather than only styled text (as code
 * editors and terminals copy).
 * @param html The pasted HTML.
 * @returns Returns `true` to convert it with {@link htmlToMarkdown}.
 */
export function hasFormatting(html: string): boolean {
  return formatting.test(html);
}

/**
 * Turns HTML pasted from a web page or another app into clean Markdown. The HTML is parsed into an
 * inert document (nothing in it runs or loads) and only its text and plain structure are kept:
 * headings, paragraphs, emphasis, lists, quotes, code, tables and web or mail links. Scripts,
 * styles, frames, forms, pictures and every attribute other than a safe link address are dropped,
 * and characters that Markdown would read as markup or HTML are escaped, so the result can only
 * ever render as the text that was copied.
 * @param html The pasted HTML.
 * @returns Returns the Markdown.
 */
export function htmlToMarkdown(html: string): string {
  const document: Document = new DOMParser().parseFromString(html, 'text/html');
  const text: string = new MarkdownWriter().blocksOf(document.body);
  return text
    .replace(/ *\uE000 */g, '\\\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Walks the parsed HTML, writing Markdown. */
class MarkdownWriter {
  public blocksOf(node: Node, listDepth: number = 0): string {
    let out: string = '';
    let inline: string = '';
    const flush: () => void = (): void => {
      const trimmed: string = inline.replace(/\s+/g, ' ').trim();
      if (trimmed !== '') {
        out += `${trimmed}\n\n`;
      }
      inline = '';
    };
    for (const child of Array.from(node.childNodes)) {
      if (child instanceof Element && this.isBlock(child)) {
        flush();
        out += this.block(child, listDepth);
      } else {
        inline += this.inlineOf(child);
      }
    }
    flush();
    return out;
  }

  private isBlock(element: Element): boolean {
    const tag: string = element.tagName.toLowerCase();
    return (
      blocks.has(tag) || /^h[1-6]$/.test(tag) || ['ul', 'ol', 'li', 'blockquote', 'pre', 'table', 'hr'].includes(tag)
    );
  }

  private block(element: Element, listDepth: number): string {
    const tag: string = element.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      const text: string = this.inlineText(element);
      return text === '' ? '' : `${'#'.repeat(Number(tag.slice(1)))} ${text}\n\n`;
    }
    switch (tag) {
      case 'hr':
        return '---\n\n';
      case 'pre':
        return this.codeBlock(element);
      case 'blockquote': {
        const inner: string = this.blocksOf(element, listDepth).trim();
        return inner === ''
          ? ''
          : `${inner
              .split('\n')
              .map((line: string): string => (line === '' ? '>' : `> ${line}`))
              .join('\n')}\n\n`;
      }
      case 'ul':
      case 'ol':
        return `${this.list(element, tag === 'ol', listDepth)}\n`;
      case 'li':
        return this.blocksOf(element, listDepth);
      case 'table':
        return this.table(element);
      default:
        return this.blocksOf(element, listDepth);
    }
  }

  private list(element: Element, isOrdered: boolean, depth: number): string {
    const indent: string = '  '.repeat(depth);
    let number: number = Number(element.getAttribute('start') ?? '1') || 1;
    let out: string = '';
    for (const item of Array.from(element.children)) {
      if (item.tagName.toLowerCase() !== 'li') {
        continue;
      }
      const marker: string = isOrdered ? `${String(number++)}. ` : '- ';
      let text: string = '';
      let nested: string = '';
      for (const child of Array.from(item.childNodes)) {
        if (child instanceof Element && ['ul', 'ol'].includes(child.tagName.toLowerCase())) {
          nested += this.list(child, child.tagName.toLowerCase() === 'ol', depth + 1);
        } else if (child instanceof Element && this.isBlock(child)) {
          text += ` ${this.blocksOf(child, depth + 1)}`;
        } else {
          text += this.inlineOf(child);
        }
      }
      out += `${indent}${marker}${text.replace(/\s+/g, ' ').trim()}\n${nested}`;
    }
    return out;
  }

  private table(element: Element): string {
    const rows: Array<Array<string>> = Array.from(element.querySelectorAll('tr')).map(
      (row: HTMLTableRowElement): Array<string> =>
        Array.from(row.cells).map((cell: HTMLTableCellElement): string =>
          this.inlineText(cell).replaceAll(lineBreak, ' '),
        ),
    );
    const width: number = Math.max(0, ...rows.map((row: Array<string>): number => row.length));
    if (width === 0) {
      return '';
    }
    const padded: Array<Array<string>> = rows.map((row: Array<string>): Array<string> => [
      ...row,
      ...Array.from({ length: width - row.length }, (): string => ''),
    ]);
    const line: (cells: ReadonlyArray<string>) => string = (cells: ReadonlyArray<string>): string =>
      `| ${cells.join(' | ')} |`;
    const [head = [], ...body]: Array<Array<string>> = padded;
    return `${[line(head), line(Array.from({ length: width }, (): string => '---')), ...body.map(line)].join('\n')}\n\n`;
  }

  private codeBlock(element: Element): string {
    const code: string = element.textContent.replace(/\n$/, '');
    const longest: number = Math.max(
      2,
      ...Array.from(code.matchAll(/`+/g), (run: RegExpMatchArray): number => run[0].length),
    );
    const fence: string = '`'.repeat(longest + 1);
    const language: string = /language-([\w+#-]+)/.exec(element.querySelector('code')?.className ?? '')?.[1] ?? '';
    return `${fence}${language}\n${code}\n${fence}\n\n`;
  }

  private inlineText(element: Element): string {
    return Array.from(element.childNodes)
      .map((child: ChildNode): string => this.inlineOf(child))
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private inlineOf(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeMarkdown(node.textContent ?? '');
    }
    if (!(node instanceof Element)) {
      return '';
    }
    const tag: string = node.tagName.toLowerCase();
    if (dropped.has(tag)) {
      return '';
    }
    if (this.isBlock(node)) {
      return ` ${this.inlineText(node)} `;
    }
    switch (tag) {
      case 'br':
        return lineBreak;
      case 'strong':
      case 'b':
        return this.wrap(node, '**');
      case 'em':
      case 'i':
        return this.wrap(node, '*');
      case 's':
      case 'del':
      case 'strike':
        return this.wrap(node, '~~');
      case 'code': {
        const code: string = node.textContent.replace(/\s+/g, ' ');
        const fence: string = code.includes('`') ? '``' : '`';
        const pad: string = code.startsWith('`') || code.endsWith('`') ? ' ' : '';
        return code.trim() === '' ? '' : `${fence}${pad}${code}${pad}${fence}`;
      }
      case 'a':
        return this.link(node);
      default:
        return Array.from(node.childNodes)
          .map((child: ChildNode): string => this.inlineOf(child))
          .join('');
    }
  }

  private wrap(element: Element, mark: string): string {
    const inner: string = this.inlineText(element);
    return inner === '' ? '' : `${mark}${inner}${mark}`;
  }

  private link(element: Element): string {
    const text: string = this.inlineText(element);
    const href: string = (element.getAttribute('href') ?? '').trim();
    if (!safeHref.test(href) || /[\s<>]/.test(href)) {
      return text;
    }
    const address: string = href.replace(/[()]/g, (bracket: string): string => (bracket === '(' ? '%28' : '%29'));
    return `[${text === '' ? escapeMarkdown(href) : text}](${address})`;
  }
}

/**
 * Escapes text so Markdown shows it as written: no emphasis, links, code or HTML from characters
 * that happened to be in the copied text.
 * @param text The text.
 * @returns Returns the escaped text.
 */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/[\\`*_[\]<>~|]/g, '\\$&')
    .replace(/&(?=#?\w+;)/g, '\\&')
    .replace(/^(\s*)([#>+-]|\d+[.)])(?=\s)/gm, '$1\\$2');
}
