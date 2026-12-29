import { sniffImageType } from '@shared/files/sniff-image-type';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { ArticleBlockKind, type ArticleBlock, type PageArticle } from '@shared/web/page-article';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import type { PageArticleReader } from '../../web/page-article/page-article-reader';
import { articleMarkdown } from './article-markdown';
import { BrowserActionError } from './browser-action-error';
import { escapeMarkdownText } from './escape-markdown-text';
import { isTinyPicture } from './is-tiny-picture';
import type { KeptItem } from './kept-item';
import type { NotePicture } from './note-picture';
import type { PagePictureFetcher } from './page-picture-fetcher';
import type { PageToSave } from './page-to-save';
import type { SavedPage } from './saved-page';
import type { SavedPicture } from './saved-picture';
import { savedFromLine } from './saved-from-line';
import { selectionMarkdown } from './selection-markdown';

const keptItemSchema: ZodType<KeptItem> = z.object({ title: z.string() });

/** The most a picture, and all of a page's pictures, may take. */
const largestPicture: number = 10 * 1024 * 1024;
const largestPictures: number = 50 * 1024 * 1024;
/** How long fetching a page's pictures may take, all told. */
const picturesTimeoutMs: number = 20_000;
/** The longest a note made from a page may be, leaving room under notes' own limit. */
const longestBody: number = 4_000_000;

/**
 * Keeps a page in notes or to-dos when the user asks from the browser's menus, through those
 * parts' actions: the browser never imports them. To notes go the whole article (its text as
 * escaped Markdown and its pictures as copies, fetched by the main process through the page's own
 * session, so the note reads the same offline and nothing in it loads from the web), the text the
 * user selected, or the link alone; each starts with the address and the date it was saved.
 */
export class PageHandoff {
  public constructor(
    private readonly actions: ActionRegistry,
    private readonly articles: PageArticleReader,
    private readonly pictures: PagePictureFetcher,
    private readonly now: () => Date = (): Date => new Date(),
  ) {}

  /**
   * The page's article and its pictures; only its link when the page has no article.
   * @param page The page.
   * @returns Returns the note's title, and whether the article came.
   */
  public async articleToNotes(page: PageToSave): Promise<SavedPage> {
    const article: PageArticle | undefined =
      page.contentsId === undefined ? undefined : await this.articles.read(page.contentsId, true);
    if (article === undefined || page.contentsId === undefined) {
      return { title: await this.linkToNotes(page.title, page.url), hasArticle: false };
    }
    const kept: ReadonlyArray<SavedPicture> = await this.fetchPictures(page.contentsId, article.blocks);
    const references: Map<string, string> = new Map<string, string>(
      kept.map((picture: SavedPicture, index: number): [string, string] => [
        picture.source,
        `picture:${String(index)}`,
      ]),
    );
    const name: string = this.titleOf(article.title === '' ? page.title : article.title, page.url);
    const byline: string = article.byline === undefined ? '' : `\n\n${escapeMarkdownText(article.byline)}`;
    const text: string = articleMarkdown(article, (source: string): string | undefined => references.get(source));
    const body: string = `${savedFromLine(page.url, this.now())}${byline}\n\n${text}\n`.slice(0, longestBody);
    const title: string = await this.run('notes.create-note-with-pictures', {
      title: name,
      body,
      tags: ['web'],
      pictures: kept.map((picture: SavedPicture): NotePicture => ({
        fileName: picture.fileName,
        dataUrl: picture.dataUrl,
      })),
    });
    return { title, hasArticle: true };
  }

  /** The page's title and address alone. */
  public async linkToNotes(title: string, url: string): Promise<string> {
    const name: string = this.titleOf(title, url);
    return this.run('notes.create-note', {
      title: name,
      body: `${savedFromLine(url, this.now())}\n\n[${name.replace(/[[\]]/g, '')}](<${url}>)\n`,
      tags: ['web'],
    });
  }

  /**
   * The text the user selected on the page, as a quote.
   * @param title The page's title.
   * @param url The page's address.
   * @param selection The selected text.
   */
  public async selectionToNotes(title: string, url: string, selection: string): Promise<string> {
    const quote: string = selectionMarkdown(selection);
    if (quote === '') {
      throw new BrowserActionError('Nothing is selected.');
    }
    return this.run('notes.create-note', {
      title: this.titleOf(title, url),
      body: `${savedFromLine(url, this.now())}\n\n${quote}\n`.slice(0, longestBody),
      tags: ['web'],
    });
  }

  /** The page's address is the to-do's source (a link back to the page), not text in its notes. */
  public async toTodo(title: string, url: string): Promise<string> {
    const name: string = this.titleOf(title, url);
    return this.run('todos.create-todo', {
      todo: { title: name, tags: ['web'], source: { kind: TodoSourceKind.Web, url, title: name } },
    });
  }

  // Each picture once, by its address; only what really is a PNG, JPEG, GIF or WebP (never an SVG,
  // which can carry a script) and isn't a tracking pixel, within the limits.
  private async fetchPictures(
    contentsId: number,
    blocks: ReadonlyArray<ArticleBlock>,
  ): Promise<ReadonlyArray<SavedPicture>> {
    const sources: ReadonlyArray<string> = [
      ...new Set<string>(
        blocks
          .filter((block: ArticleBlock): boolean => block.kind === ArticleBlockKind.Picture)
          .map((block: ArticleBlock): string => block.source ?? '')
          .filter((source: string): boolean => source !== ''),
      ),
    ];
    const signal: AbortSignal = AbortSignal.timeout(picturesTimeoutMs);
    const fetched: ReadonlyArray<Uint8Array | undefined> = await Promise.all(
      sources.map(async (source: string): Promise<Uint8Array | undefined> =>
        this.pictures.fetch(contentsId, source, largestPicture, signal),
      ),
    );
    const kept: Array<SavedPicture> = [];
    let total: number = 0;
    fetched.forEach((bytes: Uint8Array | undefined, index: number): void => {
      const source: string | undefined = sources[index];
      const type: string | undefined = bytes === undefined ? undefined : sniffImageType(bytes);
      if (bytes === undefined || source === undefined || type === undefined || isTinyPicture(bytes)) {
        return;
      }
      total += bytes.byteLength;
      if (total > largestPictures) {
        return;
      }
      kept.push({
        source,
        fileName: this.fileNameOf(source, type),
        dataUrl: `data:${type};base64,${Buffer.from(bytes).toString('base64')}`,
      });
    });
    return kept;
  }

  private fileNameOf(source: string, type: string): string {
    let last: string = new URL(source).pathname.split('/').at(-1) ?? '';
    try {
      last = decodeURIComponent(last);
    } catch {
      // A name that is not valid percent-encoding is used as it is.
    }
    const name: string = last
      .replace(/[^\w .-]/g, '')
      .trim()
      .slice(0, 100);
    return name === '' ? `picture.${type.slice('image/'.length)}` : name;
  }

  private async run(name: string, input: unknown): Promise<string> {
    const action: RegisteredAction | undefined = this.actions.get(name);
    if (action === undefined) {
      throw new BrowserActionError(`${name} is not available.`);
    }
    return keptItemSchema.parse(await action.invoke(input)).title;
  }

  private titleOf(title: string, url: string): string {
    const trimmed: string = title.replace(/\s+/g, ' ').trim();
    return (trimmed === '' ? url : trimmed).slice(0, 200);
  }
}
