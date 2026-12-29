import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { ArticleBlockKind, type PageArticle } from '@shared/web/page-article';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import { PageArticleReader, PageArticleSender } from '../../web/page-article/page-article-reader';
import { BrowserActionError } from './browser-action-error';
import { PageHandoff } from './page-handoff';
import { PagePictureFetcher } from './page-picture-fetcher';
import type { SavedPage } from './saved-page';

const savedAt: Date = new Date('2026-12-12T12:00:00Z');
const png: Uint8Array = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR42mNk+M9QzwAEjDAGACCDAv8cI7IoAAAAAElFTkSuQmCC',
  'base64',
);
const pixel: Uint8Array = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** A page that answers with the article given, as its preload would. */
class AnsweringPage extends PageArticleSender {
  public reader: PageArticleReader | undefined = undefined;
  public readonly asked: Array<boolean> = [];

  public constructor(private readonly article: PageArticle | null) {
    super();
  }

  public send(contentsId: number, token: string, withPictures: boolean): boolean {
    this.asked.push(withPictures);
    queueMicrotask((): void => {
      this.reader?.receive({ token, article: this.article }, { senderId: contentsId, isTopFrame: true });
    });
    return true;
  }
}

class WebOf extends PagePictureFetcher {
  public readonly fetched: Array<string> = [];

  public constructor(private readonly pictures: ReadonlyMap<string, Uint8Array>) {
    super();
  }

  public async fetch(_contentsId: number, address: string): Promise<Uint8Array | undefined> {
    this.fetched.push(address);
    return Promise.resolve(this.pictures.get(address));
  }
}

function registryWith(received: Array<Record<string, unknown>>): ActionRegistry {
  const registry: ActionRegistry = new ActionRegistry();
  for (const [name, part] of [
    ['notes.create-note', OrbitPartName.Notes],
    ['notes.create-note-with-pictures', OrbitPartName.Notes],
    ['todos.create-todo', OrbitPartName.Todos],
  ] as const) {
    registry.register<Record<string, unknown>, unknown>({
      name,
      part,
      title: name,
      description: name,
      effect: ActionEffect.Change,
      input: z.record(z.string(), z.unknown()),
      run: async (input: Record<string, unknown>): Promise<unknown> => {
        received.push({ action: name, ...input });
        return Promise.resolve({ id: '1', title: 'Kept' });
      },
    });
  }
  return registry;
}

function handoffFor(
  article: PageArticle | null,
  received: Array<Record<string, unknown>>,
  web: WebOf = new WebOf(new Map<string, Uint8Array>()),
): [PageHandoff, AnsweringPage] {
  const page: AnsweringPage = new AnsweringPage(article);
  const reader: PageArticleReader = new PageArticleReader(page, (): string => '6f1d1c0e-3c55-4c55-9a43-2f2a6f9c2b10');
  page.reader = reader;
  return [new PageHandoff(registryWith(received), reader, web, (): Date => savedAt), page];
}

const hostile: PageArticle = {
  title: 'Comets',
  byline: 'By *Ada*',
  isRightToLeft: false,
  blocks: [
    { kind: ArticleBlockKind.Heading, level: 1, text: 'Where they come from' },
    {
      kind: ArticleBlockKind.Paragraph,
      text: 'Icy <script>alert(1)</script> bodies ![x](https://tracker.example/t.gif) [[Secret]] <img src=x onerror=alert(1)>',
    },
    { kind: ArticleBlockKind.Picture, text: 'A comet', source: 'https://cdn.example/comet.png' },
    { kind: ArticleBlockKind.Picture, text: 'Pixel', source: 'https://ads.example/p.png' },
    { kind: ArticleBlockKind.Picture, text: 'Fake', source: 'https://cdn.example/evil.svg' },
    { kind: ArticleBlockKind.Picture, text: 'Gone', source: 'https://cdn.example/404.png' },
    { kind: ArticleBlockKind.ListItem, text: 'The Kuiper belt' },
    { kind: ArticleBlockKind.ListItem, text: '# not a heading' },
    { kind: ArticleBlockKind.Code, text: 'a ``` b' },
  ],
};

describe('PageHandoff', (): void => {
  it('saves the whole article with its pictures, as text that can neither run nor load', async (): Promise<void> => {
    const received: Array<Record<string, unknown>> = [];
    const web: WebOf = new WebOf(
      new Map<string, Uint8Array>([
        ['https://cdn.example/comet.png', png],
        ['https://ads.example/p.png', pixel],
        ['https://cdn.example/evil.svg', Buffer.from('<svg onload="alert(1)"/>')],
      ]),
    );
    const [handoff, page]: [PageHandoff, AnsweringPage] = handoffFor(hostile, received, web);

    const saved: SavedPage = await handoff.articleToNotes({
      title: 'Tab title',
      url: 'https://news.example/comets',
      contentsId: 7,
    });

    expect(saved).toEqual({ title: 'Kept', hasArticle: true });
    expect(page.asked).toEqual([true]);
    expect(web.fetched).toHaveLength(4);
    const sent: Record<string, unknown> | undefined = received[0];
    expect(sent?.['action']).toBe('notes.create-note-with-pictures');
    expect(sent?.['title']).toBe('Comets');
    expect(sent?.['pictures']).toEqual([
      { fileName: 'comet.png', dataUrl: `data:image/png;base64,${Buffer.from(png).toString('base64')}` },
    ]);
    const body: string = typeof sent?.['body'] === 'string' ? sent['body'] : '';
    expect(body).toMatch(
      /^\*Saved from \[news\.example\/comets\]\(<https:\/\/news\.example\/comets>\) on 12 December 2026\.\*\n\nBy \\\*Ada\\\*\n\n## Where they come from\n\n/,
    );
    expect(body).toContain('![A comet](picture:0)');
    expect(body).toContain('- The Kuiper belt\n- \\# not a heading');
    expect(body).toContain('````\na ``` b\n````');

    // The note as it will be shown: nothing from the page runs, and no picture loads from the web.
    const html: string = new NoteMarkdown().toHtml(body.replace('(picture:0)', `(attachment:${'e'.repeat(64)}.png)`), {
      allowHtml: true,
      resolveAttachment: (): string => 'data:image/png;base64,AAAA',
    });
    expect(html).not.toMatch(/<script|<img[^>]*src="http|<[^>]+onerror|<svg|class="wiki-link"/);
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain('&lt;script&gt;');
  });

  it('keeps the link alone, and says so, when the page has no article', async (): Promise<void> => {
    const received: Array<Record<string, unknown>> = [];
    const [handoff]: [PageHandoff, AnsweringPage] = handoffFor(null, received);
    await expect(
      handoff.articleToNotes({ title: 'Sign in', url: 'https://a.example/', contentsId: 7 }),
    ).resolves.toEqual({ title: 'Kept', hasArticle: false });
    expect(received[0]?.['action']).toBe('notes.create-note');
  });

  it('saves the link only, with where and when', async (): Promise<void> => {
    const received: Array<Record<string, unknown>> = [];
    const [handoff]: [PageHandoff, AnsweringPage] = handoffFor(null, received);
    await expect(handoff.linkToNotes('  Orbit [docs] ', 'https://example.com/a b')).resolves.toBe('Kept');
    await expect(handoff.toTodo('', 'https://example.com/')).resolves.toBe('Kept');
    expect(received).toEqual([
      {
        action: 'notes.create-note',
        title: 'Orbit [docs]',
        body:
          '*Saved from [example.com/a%20b](<https://example.com/a%20b>) on 12 December 2026.*\n\n' +
          '[Orbit docs](<https://example.com/a b>)\n',
        tags: ['web'],
      },
      {
        action: 'todos.create-todo',
        todo: {
          title: 'https://example.com/',
          tags: ['web'],
          source: { kind: TodoSourceKind.Web, url: 'https://example.com/', title: 'https://example.com/' },
        },
      },
    ]);
  });

  it('saves the selected text as a quote', async (): Promise<void> => {
    const received: Array<Record<string, unknown>> = [];
    const [handoff]: [PageHandoff, AnsweringPage] = handoffFor(null, received);
    await handoff.selectionToNotes(
      'Comets',
      'https://news.example/',
      'Icy bodies.\n\n<b>Tails</b> ![x](https://t.example/p)',
    );
    expect(received[0]?.['body']).toBe(
      '*Saved from [news.example](<https://news.example/>) on 12 December 2026.*\n\n' +
        '> Icy bodies.\n>\n> \\<b\\>Tails\\</b\\> \\!\\[x\\](https://t.example/p)\n',
    );
    await expect(handoff.selectionToNotes('Comets', 'https://news.example/', '  \n ')).rejects.toBeInstanceOf(
      BrowserActionError,
    );
  });

  it('says so when the part is not there', async (): Promise<void> => {
    const page: AnsweringPage = new AnsweringPage(null);
    const handoff: PageHandoff = new PageHandoff(
      new ActionRegistry(),
      new PageArticleReader(page),
      new WebOf(new Map<string, Uint8Array>()),
    );
    await expect(handoff.linkToNotes('A', 'https://a.example/')).rejects.toBeInstanceOf(BrowserActionError);
  });
});
