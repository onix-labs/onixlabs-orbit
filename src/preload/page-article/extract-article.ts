import { isProbablyReaderable, Readability } from '@mozilla/readability';
import { type ArticleBlock, ArticleBlockKind, type PageArticle } from '@shared/web/page-article';
import { longestArticleBlock, mostArticleBlocks } from '@shared/web/page-article-schema';

/** Elements whose text is one block, and what they become. */
const blockKinds: ReadonlyMap<string, ArticleBlockKind> = new Map<string, ArticleBlockKind>([
  ['P', ArticleBlockKind.Paragraph],
  ['FIGCAPTION', ArticleBlockKind.Paragraph],
  ['DT', ArticleBlockKind.Paragraph],
  ['DD', ArticleBlockKind.Paragraph],
  ['BLOCKQUOTE', ArticleBlockKind.Quote],
  ['LI', ArticleBlockKind.ListItem],
  ['PRE', ArticleBlockKind.Code],
  ['H1', ArticleBlockKind.Heading],
  ['H2', ArticleBlockKind.Heading],
  ['H3', ArticleBlockKind.Heading],
  ['H4', ArticleBlockKind.Heading],
  ['H5', ArticleBlockKind.Heading],
  ['H6', ArticleBlockKind.Heading],
]);

/** Elements left out of an article's text altogether. */
/** The least text an article has, in characters. */
const shortestArticle: number = 200;
/** The most text an article brings, in characters. */
const mostCharacters: number = 2_000_000;

const skipped: ReadonlySet<string> = new Set<string>([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'IFRAME',
  'BUTTON',
]);

/**
 * Whether a page looks like an article worth showing in reader view.
 * @param document The page's document.
 */
export function looksLikeArticle(document: Document): boolean {
  try {
    return isProbablyReaderable(document);
  } catch {
    return false;
  }
}

/**
 * Pulls the article out of a page with Mozilla's Readability, working on a copy so the page itself
 * is untouched, and turns it into plain-text blocks: headings, paragraphs, quotes, list items and
 * code. No HTML, links, pictures or styles come out, so nothing of the page can run or load where
 * the article is shown.
 * @param document The page's document.
 * @returns Returns the article, or `null` when the page has none.
 */
export function extractArticle(document: Document): PageArticle | null {
  const copy: Node = document.cloneNode(true);
  if (!(copy instanceof Document)) {
    return null;
  }
  const parsed: ReturnType<Readability<Node>['parse']> = new Readability<Node>(copy, {
    serializer: (node: Node): Node => node,
  }).parse();
  const content: Node | null | undefined = parsed?.content;
  // Too little text to be an article: Readability always finds something.
  if (
    parsed === null ||
    content === null ||
    content === undefined ||
    clean(parsed.textContent ?? '').length < shortestArticle
  ) {
    return null;
  }
  const blocks: Array<ArticleBlock> = [];
  collect(content, blocks, { characters: 0 });
  if (blocks.length === 0) {
    return null;
  }
  return {
    title: clean(parsed.title ?? document.title).slice(0, 1000),
    byline: optional(parsed.byline, 500),
    siteName: optional(parsed.siteName, 200),
    lang: /^[A-Za-z0-9-]{1,35}$/.test(parsed.lang ?? '') ? (parsed.lang ?? undefined) : undefined,
    isRightToLeft: parsed.dir === 'rtl',
    blocks,
  };
}

function collect(node: Node, blocks: Array<ArticleBlock>, budget: { characters: number }): void {
  const add: (block: ArticleBlock) => void = (block: ArticleBlock): void => {
    budget.characters += block.text.length;
    blocks.push(block);
  };
  for (const child of [...node.childNodes]) {
    if (blocks.length >= mostArticleBlocks || budget.characters >= mostCharacters) {
      return;
    }
    if (child.nodeType === Node.TEXT_NODE) {
      const text: string = clean(child.textContent ?? '');
      if (text !== '') {
        add({ kind: ArticleBlockKind.Paragraph, text: text.slice(0, longestArticleBlock) });
      }
      continue;
    }
    if (!(child instanceof Element) || skipped.has(child.tagName.toUpperCase())) {
      continue;
    }
    const tag: string = child.tagName.toUpperCase();
    const kind: ArticleBlockKind | undefined = blockKinds.get(tag);
    // A list item or quote holding paragraphs of its own is opened up instead.
    const hasBlocks: boolean =
      kind !== ArticleBlockKind.Code && child.querySelector('p, li, h1, h2, h3, h4, h5, h6, pre') !== null;
    if (kind === undefined || hasBlocks) {
      collect(child, blocks, budget);
      continue;
    }
    const text: string =
      kind === ArticleBlockKind.Code ? child.textContent.replace(/\s+$/, '') : clean(child.textContent);
    if (text === '') {
      continue;
    }
    add({
      kind,
      level: kind === ArticleBlockKind.Heading ? Math.min(3, Math.max(1, Number(tag.slice(1)) - 1)) : undefined,
      text: text.slice(0, longestArticleBlock),
    });
  }
}

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function optional(text: string | null | undefined, longest: number): string | undefined {
  const cleaned: string = clean(text ?? '');
  return cleaned === '' ? undefined : cleaned.slice(0, longest);
}
