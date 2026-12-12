import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ReaderFont, type ReaderStyle, ReaderTheme } from '@shared/browser/reader-style';
import { ArticleBlockKind } from '@shared/web/page-article';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ReaderView } from './reader-view';

describe('ReaderView', (): void => {
  let fixture: ComponentFixture<ReaderView>;
  let changes: Array<ReaderStyle>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ReaderView);
    fixture.componentRef.setInput('article', {
      title: 'Comets',
      byline: 'By Ada',
      isRightToLeft: false,
      blocks: [
        { kind: ArticleBlockKind.Heading, level: 1, text: 'Where they come from' },
        { kind: ArticleBlockKind.Paragraph, text: '<img src=x onerror="window.hacked = true">' },
        { kind: ArticleBlockKind.ListItem, text: 'The Oort cloud' },
      ],
    });
    fixture.componentRef.setInput('style', { font: ReaderFont.Serif, size: 3, theme: ReaderTheme.Auto });
    fixture.componentRef.setInput('host', 'news.example');
    changes = [];
    fixture.componentInstance.styleChange.subscribe((style: ReaderStyle): void => {
      changes.push(style);
    });
    await fixture.whenStable();
  });

  it('shows the article as text, never as markup', (): void => {
    const view: HTMLElement | undefined = queryByTestId(fixture, 'reader-view');
    expect(view?.querySelector('h1')?.textContent).toBe('Comets');
    expect(view?.querySelector('h2')?.textContent).toBe('Where they come from');
    expect(view?.textContent).toContain('<img src=x onerror="window.hacked = true">');
    expect(view?.querySelector('img')).toBeNull();
    expect(view?.textContent).toContain('news.example');
  });

  it('changes the size, font and colours', (): void => {
    queryByTestId(fixture, 'reader-larger')?.click();
    queryByTestId(fixture, 'reader-sans')?.click();
    queryByTestId(fixture, 'reader-theme-sepia')?.click();
    expect(changes).toEqual([
      { font: ReaderFont.Serif, size: 4, theme: ReaderTheme.Auto },
      { font: ReaderFont.Sans, size: 3, theme: ReaderTheme.Auto },
      { font: ReaderFont.Serif, size: 3, theme: ReaderTheme.Sepia },
    ]);
  });

  it('asks for the article’s translation', (): void => {
    let asked: number = 0;
    fixture.componentInstance.translate.subscribe((): void => {
      asked += 1;
    });

    queryByTestId(fixture, 'reader-translate')?.click();

    expect(asked).toBe(1);
  });
});
