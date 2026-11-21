import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { BookmarkTree } from './bookmark-tree';

describe('BookmarkTree', (): void => {
  const nodes: ReadonlyArray<BookmarkNode> = [
    {
      id: 'work',
      kind: BookmarkKind.Folder,
      title: 'Work',
      url: undefined,
      children: [
        { id: 'mail', kind: BookmarkKind.Bookmark, title: 'Mail', url: 'https://mail.example/', children: [] },
      ],
    },
  ];
  let fixture: ComponentFixture<BookmarkTree>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(BookmarkTree);
    fixture.componentRef.setInput('nodes', nodes);
    await fixture.whenStable();
  });

  it('opens a folder in place, then a bookmark in it', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.open.subscribe((url: string): void => {
      seen.push(url);
    });
    expect(queryByTestId(fixture, 'tree-mail')).toBeUndefined();
    queryByTestId(fixture, 'tree-work')?.click();
    await fixture.whenStable();
    queryByTestId(fixture, 'tree-mail')?.click();
    expect(seen).toEqual(['https://mail.example/']);
  });

  it('shows a bookmark’s site icon, and the bookmark mark where it has none', async (): Promise<void> => {
    fixture.componentRef.setInput('nodes', [
      ...nodes,
      { id: 'docs', kind: BookmarkKind.Bookmark, title: 'Docs', url: 'https://docs.example/a', children: [] },
      { id: 'blog', kind: BookmarkKind.Bookmark, title: 'Blog', url: 'https://blog.example/', children: [] },
    ]);
    fixture.componentRef.setInput('icons', new Map<string, string>([['docs.example', 'data:image/png;base64,AAAA']]));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tree-docs')?.querySelector('img')?.getAttribute('src')).toBe(
      'data:image/png;base64,AAAA',
    );
    expect(queryByTestId(fixture, 'tree-blog')?.querySelector('img')).toBeNull();
  });

  it('passes the icons down into folders', async (): Promise<void> => {
    fixture.componentRef.setInput('icons', new Map<string, string>([['mail.example', 'data:image/png;base64,AAAA']]));
    queryByTestId(fixture, 'tree-work')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tree-mail')?.querySelector('img')).not.toBeNull();
  });
});
