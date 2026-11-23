import { ArticleBlockKind, type PageArticle } from '@shared/web/page-article';
import { describe, expect, it } from 'vitest';

import { PageArticleReader, PageArticleSender } from './page-article-reader';

const token: string = '6f1d1c0e-3c55-4c55-9a43-2f2a6f9c2b10';
const article: PageArticle = {
  title: 'Comets',
  isRightToLeft: false,
  blocks: [{ kind: ArticleBlockKind.Paragraph, text: 'Icy.' }],
};

class RecordingSender extends PageArticleSender {
  public readonly asked: Array<number> = [];
  public isOpen: boolean = true;

  public send(contentsId: number): boolean {
    this.asked.push(contentsId);
    return this.isOpen;
  }
}

describe('PageArticleReader', (): void => {
  it('takes the answer from the page asked, quoting the token', async (): Promise<void> => {
    const sender: RecordingSender = new RecordingSender();
    const reader: PageArticleReader = new PageArticleReader(sender, (): string => token);
    const read: Promise<PageArticle | undefined> = reader.read(7);
    // Another page, a frame, and a wrong token are all ignored.
    reader.receive({ token, article: { ...article, title: 'Forged' } }, { senderId: 8, isTopFrame: true });
    reader.receive({ token, article: { ...article, title: 'Framed' } }, { senderId: 7, isTopFrame: false });
    reader.receive(
      { token: '0b8e6f9a-1d2c-4e3f-8a9b-7c6d5e4f3a21', article: { ...article, title: 'Guessed' } },
      { senderId: 7, isTopFrame: true },
    );
    reader.receive({ token, article }, { senderId: 7, isTopFrame: true });
    expect(await read).toEqual(article);
    expect(sender.asked).toEqual([7]);
  });

  it('answers nothing for a page without an article, or one that isn’t open', async (): Promise<void> => {
    const sender: RecordingSender = new RecordingSender();
    const reader: PageArticleReader = new PageArticleReader(sender, (): string => token);
    const read: Promise<PageArticle | undefined> = reader.read(7);
    reader.receive({ token, article: null }, { senderId: 7, isTopFrame: true });
    expect(await read).toBeUndefined();
    sender.isOpen = false;
    expect(await reader.read(9)).toBeUndefined();
  });
});
