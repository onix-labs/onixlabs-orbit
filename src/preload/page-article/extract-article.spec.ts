// @vitest-environment jsdom
import { type ArticleBlock, ArticleBlockKind, type PageArticle } from '@shared/web/page-article';
import { pageArticleSchema } from '@shared/web/page-article-schema';
import { beforeEach, describe, expect, it } from 'vitest';

import { extractArticle, looksLikeArticle } from './extract-article';

const paragraph: string =
  'Comets are icy bodies that release gas when they pass close to the Sun, which makes a visible ' +
  'atmosphere and sometimes a tail. They come from the outer solar system and travel on long orbits. ';

function articlePage(extra: string = ''): string {
  return `<html lang="en"><head><title>Comets, explained</title></head><body>
    <nav><a href="/">Home</a> <a href="/news">News</a> <button>Subscribe</button></nav>
    <article>
      <h1>Comets, explained</h1>
      <p class="byline">By Ada Lovelace</p>
      <p>${paragraph.repeat(3)}</p>
      <h2>Where they come from</h2>
      <p>${paragraph.repeat(2)}<a href="javascript:alert(1)">a link</a></p>
      <ul><li>The Kuiper belt</li><li>The Oort cloud</li></ul>
      <blockquote>Comets are like cats; they have tails.</blockquote>
      <pre>orbit = period(a)</pre>
      <script>window.stolen = true;</script>
      <img src="https://tracker.example/pixel.gif" onerror="alert(1)">
      ${extra}
    </article>
    <footer>Copyright</footer>
  </body></html>`;
}

describe('extractArticle', (): void => {
  beforeEach((): void => {
    document.documentElement.innerHTML = articlePage();
  });

  it('pulls out the article as plain text blocks, without the clutter round it', (): void => {
    const article: PageArticle | null = extractArticle(document);
    expect(article?.title).toBe('Comets, explained');
    const kinds: ReadonlyArray<string> = (article?.blocks ?? []).map(
      (block: { readonly kind: ArticleBlockKind; readonly text: string }): string =>
        `${block.kind}:${block.text.slice(0, 24)}`,
    );
    expect(kinds).toContain('heading:Where they come from');
    expect(kinds).toContain('list-item:The Kuiper belt');
    expect(kinds).toContain('quote:Comets are like cats; th');
    expect(kinds).toContain('code:orbit = period(a)');
    const text: string = JSON.stringify(article);
    expect(text).not.toContain('Subscribe');
    expect(text).not.toContain('Copyright');
    expect(pageArticleSchema.safeParse(article).success).toBe(true);
  });

  it('brings no markup, scripts, links or pictures, and leaves the page untouched', (): void => {
    const before: string = document.documentElement.outerHTML;
    const text: string = JSON.stringify(extractArticle(document));
    expect(text).not.toMatch(/<|javascript:|onerror|tracker\.example|stolen/);
    expect(document.documentElement.outerHTML).toBe(before);
  });

  it('turns markup in the article’s text into text, never into elements', (): void => {
    document.documentElement.innerHTML = articlePage('<p>&lt;img src=x onerror=alert(1)&gt; is shown as typed.</p>');
    const blocks: ReadonlyArray<{ readonly text: string }> = extractArticle(document)?.blocks ?? [];
    expect(blocks.some((block: { readonly text: string }): boolean => block.text.startsWith('<img src=x'))).toBe(true);
  });

  it('brings pictures only when asked, as web addresses, leaving tracking pixels and other schemes', (): void => {
    document.documentElement.innerHTML = articlePage(
      '<figure><img src="/images/comet.jpg" alt="A comet"><figcaption>Hale-Bopp</figcaption></figure>' +
        '<p>Seen in 1997. <img src="https://cdn.example/tail.png" alt="Its tail"></p>' +
        '<img src="https://ads.example/p.gif" width="1" height="1">' +
        '<img src="data:image/png;base64,AAAA"><img src="javascript:alert(1)">',
    );
    const base: string = document.baseURI;

    const saved: PageArticle | null = extractArticle(document, true);

    const pictures: ReadonlyArray<ArticleBlock> = (saved?.blocks ?? []).filter(
      (block: ArticleBlock): boolean => block.kind === ArticleBlockKind.Picture,
    );
    expect(pictures).toEqual([
      { kind: ArticleBlockKind.Picture, text: '', source: 'https://tracker.example/pixel.gif' },
      { kind: ArticleBlockKind.Picture, text: 'A comet', source: new URL('/images/comet.jpg', base).href },
      { kind: ArticleBlockKind.Picture, text: 'Its tail', source: 'https://cdn.example/tail.png' },
    ]);
    expect(pageArticleSchema.safeParse(saved).success).toBe(true);
    expect(JSON.stringify(extractArticle(document))).not.toMatch(/cdn\.example|comet\.jpg/);
  });

  it('finds no article on a page without one', (): void => {
    document.documentElement.innerHTML = '<body><nav><a href="/">Home</a></nav><button>Sign in</button></body>';
    expect(extractArticle(document)).toBeNull();
    expect(looksLikeArticle(document)).toBe(false);
  });
});
