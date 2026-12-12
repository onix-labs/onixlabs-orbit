import { isProbablyReaderable, Readability } from '@mozilla/readability';
import { type ArticleBlock, ArticleBlockKind, type PageArticle } from '@shared/web/page-article';
import {
  longestArticleBlock,
  longestPictureAddress,
  mostArticleBlocks,
  mostArticlePictures,
} from '@shared/web/page-article-schema';

import type { ArticleBudget } from './article-budget';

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
 * code. No HTML, links or styles come out, so nothing of the page can run or load where the
 * article is shown. Pictures come out only when asked for (saving the page to notes), and then
 * only as their description and absolute `http(s)` address, for the main process to fetch; tiny
 * ones (tracking pixels) are left out.
 * @param document The page's document.
 * @param withPictures Whether to bring the pictures' addresses.
 * @returns Returns the article, or `null` when the page has none.
 */
export function extractArticle(document: Document, withPictures: boolean = false): PageArticle | null {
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
  collect(content, blocks, { characters: 0, pictures: 0, base: withPictures ? document.baseURI : undefined });
  if (blocks.every((block: ArticleBlock): boolean => block.kind === ArticleBlockKind.Picture)) {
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

function collect(node: Node, blocks: Array<ArticleBlock>, budget: ArticleBudget): void {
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
    if (tag === 'IMG') {
      addPicture(child, blocks, budget);
      continue;
    }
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
    if (text !== '') {
      add({
        kind,
        level: kind === ArticleBlockKind.Heading ? Math.min(3, Math.max(1, Number(tag.slice(1)) - 1)) : undefined,
        text: text.slice(0, longestArticleBlock),
      });
    }
    // A picture inside a paragraph (or a caption) follows its text.
    for (const picture of Array.from(child.querySelectorAll('img'))) {
      addPicture(picture, blocks, budget);
    }
  }
}

// A picture's description and absolute web address, when pictures were asked for. Tracking pixels
// (said to be a pixel or two wide or high), and anything not on the web (`data:`, `blob:`,
// `javascript:`), stay behind.
function addPicture(image: Element, blocks: Array<ArticleBlock>, budget: ArticleBudget): void {
  if (budget.base === undefined || budget.pictures >= mostArticlePictures) {
    return;
  }
  const isTiny: boolean = ['width', 'height'].some((side: string): boolean => {
    const size: number = Number.parseInt(image.getAttribute(side) ?? '', 10);
    return Number.isFinite(size) && size <= 2;
  });
  const written: string = (image.getAttribute('src') ?? image.getAttribute('data-src') ?? '').trim();
  let source: URL;
  try {
    source = new URL(written, budget.base);
  } catch {
    return;
  }
  if (isTiny || written === '' || (source.protocol !== 'https:' && source.protocol !== 'http:')) {
    return;
  }
  if (source.href.length > longestPictureAddress) {
    return;
  }
  budget.pictures++;
  blocks.push({
    kind: ArticleBlockKind.Picture,
    text: clean(image.getAttribute('alt') ?? '').slice(0, 500),
    source: source.href,
  });
}

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function optional(text: string | null | undefined, longest: number): string | undefined {
  const cleaned: string = clean(text ?? '');
  return cleaned === '' ? undefined : cleaned.slice(0, longest);
}
