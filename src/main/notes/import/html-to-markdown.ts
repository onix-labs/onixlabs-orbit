import type { HtmlNode } from './html-node';
import { parseHtml } from './parse-html';

const inlineElements: ReadonlySet<string> = new Set<string>([
  '#text',
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'br',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'font',
  'i',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strike',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var',
]);
const skipped: ReadonlySet<string> = new Set<string>([
  'head',
  'script',
  'style',
  'title',
  'template',
  'noscript',
  'iframe',
  'object',
  'svg',
  'button',
  'select',
  'textarea',
  'form',
  'nav',
]);

/**
 * Turns an HTML file into Markdown: headings, paragraphs, emphasis, links, images, lists (with
 * checkboxes), quotes, code, rules and tables. Scripts, styles, forms and navigation are dropped.
 * @param html The HTML.
 * @returns Returns the Markdown.
 */
export function htmlToMarkdown(html: string): string {
  const root: HtmlNode = parseHtml(html);
  const body: HtmlNode = find(root, 'body') ?? root;
  return blocks(body.children)
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .concat('\n');
}

function blocks(nodes: ReadonlyArray<HtmlNode>): Array<string> {
  const out: Array<string> = [];
  let run: Array<HtmlNode> = [];
  const flush: () => void = (): void => {
    const text: string = inline(run)
      .split('\n')
      .map((line: string): string => line.replace(/ {2,}/g, ' ').trim())
      .join('  \n')
      .trim();
    if (text !== '') {
      out.push(text);
    }
    run = [];
  };
  for (const node of nodes) {
    if (inlineElements.has(node.tag)) {
      run.push(node);
    } else {
      flush();
      out.push(...block(node));
    }
  }
  flush();
  return out;
}

function block(node: HtmlNode): Array<string> {
  const heading: RegExpExecArray | null = /^h([1-6])$/.exec(node.tag);
  if (heading?.[1] !== undefined) {
    const text: string = inline(node.children).replace(/\s+/g, ' ').trim();
    return text === '' ? [] : [`${'#'.repeat(Number(heading[1]))} ${text}`];
  }
  switch (node.tag) {
    case 'ul':
    case 'ol':
      return [list(node, 0)];
    case 'blockquote':
      return [
        blocks(node.children)
          .join('\n\n')
          .split('\n')
          .map((line: string): string => (line === '' ? '>' : `> ${line}`))
          .join('\n'),
      ];
    case 'pre': {
      const code: HtmlNode | undefined = find(node, 'code');
      const language: string = /language-([\w+-]+)/.exec(code?.attributes.get('class') ?? '')?.[1] ?? '';
      return [`\`\`\`${language}\n${textOf(node).replace(/\n$/, '')}\n\`\`\``];
    }
    case 'hr':
      return ['---'];
    case 'table':
      return [table(node)];
    default:
      return skipped.has(node.tag) ? [] : blocks(node.children);
  }
}

function list(node: HtmlNode, depth: number): string {
  const indent: string = '  '.repeat(depth);
  const items: ReadonlyArray<HtmlNode> = node.children.filter((child: HtmlNode): boolean => child.tag === 'li');
  return items
    .map((item: HtmlNode, index: number): string => {
      const marker: string = node.tag === 'ol' ? `${String(index + 1)}. ` : '- ';
      const nested: ReadonlyArray<HtmlNode> = item.children.filter(
        (child: HtmlNode): boolean => child.tag === 'ul' || child.tag === 'ol',
      );
      const content: string = blocks(item.children.filter((child: HtmlNode): boolean => !nested.includes(child)))
        .join('\n')
        .split('\n')
        .map((line: string, at: number): string => (at === 0 ? line : `${indent}${' '.repeat(marker.length)}${line}`))
        .join('\n');
      const children: string = nested.map((child: HtmlNode): string => `\n${list(child, depth + 1)}`).join('');
      return `${indent}${marker}${content}${children}`;
    })
    .join('\n');
}

function table(node: HtmlNode): string {
  const rows: Array<Array<string>> = descendants(node, 'tr').map((row: HtmlNode): Array<string> =>
    row.children
      .filter((cell: HtmlNode): boolean => cell.tag === 'td' || cell.tag === 'th')
      .map((cell: HtmlNode): string => inline(cell.children).replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')),
  );
  const width: number = Math.max(1, ...rows.map((row: ReadonlyArray<string>): number => row.length));
  const pad: (row: ReadonlyArray<string>) => string = (row: ReadonlyArray<string>): string =>
    `| ${Array.from({ length: width }, (_value: unknown, at: number): string => row[at] ?? '').join(' | ')} |`;
  const [header, ...body]: Array<Array<string>> = rows.length === 0 ? [[]] : rows;
  return [
    pad(header ?? []),
    `| ${Array.from({ length: width }, (): string => '---').join(' | ')} |`,
    ...body.map(pad),
  ].join('\n');
}

function inline(nodes: ReadonlyArray<HtmlNode>): string {
  return nodes.map((node: HtmlNode): string => inlineOf(node)).join('');
}

function inlineOf(node: HtmlNode): string {
  switch (node.tag) {
    case '#text':
      return node.text.replace(/\s+/g, ' ').replace(/([*`[\]])/g, '\\$1');
    case 'br':
      return '\n';
    case 'strong':
    case 'b':
      return wrap(inline(node.children), '**');
    case 'em':
    case 'i':
      return wrap(inline(node.children), '*');
    case 'del':
    case 's':
    case 'strike':
      return wrap(inline(node.children), '~~');
    case 'code':
    case 'kbd':
    case 'samp':
      return `\`${textOf(node).replace(/`/g, '')}\``;
    case 'a': {
      const text: string = inline(node.children).trim();
      const href: string = node.attributes.get('href') ?? '';
      return href === '' || href.startsWith('javascript:') ? text : `[${text}](${href.replace(/ /g, '%20')})`;
    }
    case 'img': {
      const source: string = node.attributes.get('src') ?? '';
      return source === '' ? '' : `![${node.attributes.get('alt') ?? ''}](${source.replace(/ /g, '%20')})`;
    }
    case 'input':
      return node.attributes.get('type') === 'checkbox' ? (node.attributes.has('checked') ? '[x] ' : '[ ] ') : '';
    default:
      return skipped.has(node.tag) ? '' : inline(node.children);
  }
}

function wrap(text: string, mark: string): string {
  const trimmed: string = text.trim();
  if (trimmed === '') {
    return text;
  }
  const lead: string = text.startsWith(' ') ? ' ' : '';
  const trail: string = text.endsWith(' ') ? ' ' : '';
  return `${lead}${mark}${trimmed}${mark}${trail}`;
}

function textOf(node: HtmlNode): string {
  return node.tag === '#text' ? node.text : node.children.map((child: HtmlNode): string => textOf(child)).join('');
}

function find(node: HtmlNode, tag: string): HtmlNode | undefined {
  return descendants(node, tag)[0];
}

function descendants(node: HtmlNode, tag: string): Array<HtmlNode> {
  const found: Array<HtmlNode> = [];
  for (const child of node.children) {
    if (child.tag === tag) {
      found.push(child);
    }
    found.push(...descendants(child, tag));
  }
  return found;
}
