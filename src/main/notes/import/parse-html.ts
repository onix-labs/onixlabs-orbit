import type { HtmlNode } from './html-node';

const voidElements: ReadonlySet<string> = new Set<string>([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
const rawTextElements: ReadonlySet<string> = new Set<string>(['script', 'style', 'textarea', 'title']);
/** Elements a new one of the same kind (or a block) closes, as browsers do. */
const autoClosing: ReadonlyMap<string, ReadonlySet<string>> = new Map<string, ReadonlySet<string>>([
  ['li', new Set<string>(['li'])],
  ['p', new Set<string>(['p', 'div', 'ul', 'ol', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'pre', 'blockquote'])],
  ['td', new Set<string>(['td', 'th', 'tr'])],
  ['th', new Set<string>(['td', 'th', 'tr'])],
  ['tr', new Set<string>(['tr'])],
]);
const namedEntities: ReadonlyMap<string, string> = new Map<string, string>([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' '],
  ['copy', '©'],
  ['reg', '®'],
  ['trade', '™'],
  ['hellip', '…'],
  ['mdash', '—'],
  ['ndash', '–'],
  ['lsquo', '‘'],
  ['rsquo', '’'],
  ['ldquo', '“'],
  ['rdquo', '”'],
  ['bull', '•'],
  ['middot', '·'],
  ['euro', '€'],
  ['pound', '£'],
  ['deg', '°'],
  ['times', '×'],
  ['rarr', '→'],
  ['larr', '←'],
]);

/**
 * Decodes HTML character references.
 * @param text The text.
 * @returns Returns the decoded text.
 */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match: string, name: string): string => {
    if (name.startsWith('#')) {
      const code: number =
        name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return namedEntities.get(name.toLowerCase()) ?? match;
  });
}

/**
 * A forgiving HTML parser for imported files: enough to turn saved web pages and exported notes
 * into Markdown. It never runs anything; scripts and styles become text nodes that are dropped.
 * @param html The HTML.
 * @returns Returns the document's root.
 */
export function parseHtml(html: string): HtmlNode {
  const root: HtmlNode = element('#root', new Map<string, string>());
  const stack: Array<HtmlNode> = [root];
  const tagPattern: RegExp =
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\?[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
  let last: number = 0;
  for (let match: RegExpExecArray | null = tagPattern.exec(html); match !== null; match = tagPattern.exec(html)) {
    addText(stack, html.slice(last, match.index));
    last = tagPattern.lastIndex;
    const name: string | undefined = match[2]?.toLowerCase();
    if (name === undefined) {
      continue;
    }
    if (match[1] === '/') {
      const at: number = stack.map((node: HtmlNode): string => node.tag).lastIndexOf(name);
      if (at > 0) {
        stack.length = at;
      }
      continue;
    }
    closeImplied(stack, name);
    const node: HtmlNode = element(name, parseAttributes(match[3] ?? ''));
    stack.at(-1)?.children.push(node);
    if (rawTextElements.has(name)) {
      const end: number = html.toLowerCase().indexOf(`</${name}`, last);
      const stop: number = end < 0 ? html.length : end;
      node.children.push(text(html.slice(last, stop)));
      const close: number = html.indexOf('>', stop);
      last = close < 0 ? html.length : close + 1;
      tagPattern.lastIndex = last;
    } else if (!voidElements.has(name) && match[4] !== '/') {
      stack.push(node);
    }
  }
  addText(stack, html.slice(last));
  return root;
}

function closeImplied(stack: Array<HtmlNode>, name: string): void {
  for (let at: number = stack.length - 1; at > 0; at--) {
    const open: string = stack[at]?.tag ?? '';
    if (autoClosing.get(open)?.has(name) === true) {
      stack.length = at;
      return;
    }
    if (!autoClosing.has(open)) {
      return;
    }
  }
}

function parseAttributes(source: string): ReadonlyMap<string, string> {
  const attributes: Map<string, string> = new Map<string, string>();
  const pattern: RegExp = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of source.matchAll(pattern)) {
    const name: string | undefined = match[1]?.toLowerCase();
    if (name !== undefined) {
      attributes.set(name, decodeEntities(match[2] ?? match[3] ?? match[4] ?? ''));
    }
  }
  return attributes;
}

function addText(stack: ReadonlyArray<HtmlNode>, value: string): void {
  if (value !== '') {
    stack.at(-1)?.children.push(text(decodeEntities(value)));
  }
}

function element(tag: string, attributes: ReadonlyMap<string, string>): HtmlNode {
  return { tag, attributes, children: [], text: '' };
}

function text(value: string): HtmlNode {
  return { tag: '#text', attributes: new Map<string, string>(), children: [], text: value };
}
