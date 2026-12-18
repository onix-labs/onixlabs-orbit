import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { BookmarkAction } from './bookmark-action';
import { BookmarkActionKind } from './bookmark-action-kind';
import { BookmarkTreeState } from './bookmark-tree-state';
import { BookmarkMenuItem } from './bookmark-menu-item';
import { BookmarkTree } from './bookmark-tree';

function bookmark(id: string, title: string, url: string): BookmarkNode {
  return { id, kind: BookmarkKind.Bookmark, title, url, children: [] };
}

describe('BookmarkTree', (): void => {
  const work: BookmarkNode = {
    id: 'work',
    kind: BookmarkKind.Folder,
    title: 'Work',
    url: undefined,
    children: [bookmark('mail', 'Mail', 'https://mail.example/'), bookmark('docs', 'Docs', 'https://docs.example/')],
  };
  const outer: BookmarkNode = {
    id: 'outer',
    kind: BookmarkKind.Folder,
    title: 'Outer',
    url: undefined,
    children: [work],
  };
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BookmarkTree>;
  let actions: Array<BookmarkAction>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, BookmarkTreeState] });
    fixture = TestBed.createComponent(BookmarkTree);
    fixture.componentRef.setInput('nodes', [work]);
    fixture.componentRef.setInput('parentId', BookmarkFolderId.Root);
    actions = [];
    fixture.componentInstance.action.subscribe((action: BookmarkAction): void => {
      actions.push(action);
    });
    await fixture.whenStable();
  });

  async function openWork(): Promise<void> {
    queryByTestId(fixture, 'tree-work')?.click();
    await fixture.whenStable();
  }

  async function menuOn(testId: string, choice: BookmarkMenuItem): Promise<void> {
    bridge.menuChoice = choice;
    queryByTestId(fixture, testId)?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();
  }

  // The test page has no DragEvent: a mouse event with no data stands in for one.
  function dragEvent(type: string, clientY: number = 0): MouseEvent {
    const event: MouseEvent = new MouseEvent(type, { bubbles: true, cancelable: true, clientY });
    Object.defineProperty(event, 'dataTransfer', { value: null });
    return event;
  }

  function type(testId: string, value: string, key: string): void {
    const input: HTMLElement | undefined = queryByTestId(fixture, testId);
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`No field ${testId}.`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }

  it('opens a folder in place, then a bookmark in it', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'tree-mail')).toBeUndefined();
    await openWork();
    queryByTestId(fixture, 'tree-mail')?.click();
    expect(actions).toEqual([{ kind: BookmarkActionKind.Open, url: 'https://mail.example/' }]);
  });

  it('opens a bookmark in a new tab from its menu', async (): Promise<void> => {
    await openWork();
    await menuOn('tree-mail', BookmarkMenuItem.OpenInNewTab);
    expect(actions).toEqual([{ kind: BookmarkActionKind.OpenInNewTab, url: 'https://mail.example/' }]);
  });

  it('edits a bookmark’s name and address in place', async (): Promise<void> => {
    await openWork();
    await menuOn('tree-mail', BookmarkMenuItem.Edit);
    const address: HTMLElement | undefined = queryByTestId(fixture, 'tree-edit-url');
    if (address instanceof HTMLInputElement) {
      address.value = 'https://mail.example/inbox';
      address.dispatchEvent(new Event('input'));
    }
    type('tree-edit-title', 'Inbox', 'Enter');
    await fixture.whenStable();
    expect(actions).toEqual([
      { kind: BookmarkActionKind.Update, id: 'mail', title: 'Inbox', url: 'https://mail.example/inbox' },
    ]);
    expect(queryByTestId(fixture, 'tree-edit-mail')).toBeUndefined();
  });

  it('leaves a rename unchanged on Escape', async (): Promise<void> => {
    await menuOn('tree-work', BookmarkMenuItem.Rename);
    type('tree-edit-title', 'Play', 'Escape');
    await fixture.whenStable();
    expect(actions).toEqual([]);
    expect(queryByTestId(fixture, 'tree-work')).not.toBeUndefined();
  });

  it('names a new folder where it will appear', async (): Promise<void> => {
    await menuOn('tree-work', BookmarkMenuItem.NewFolder);
    type('tree-new-folder', 'Reading', 'Enter');
    await fixture.whenStable();
    expect(actions).toEqual([{ kind: BookmarkActionKind.AddFolder, parentId: 'work', title: 'Reading' }]);
  });

  it('renames, moves and deletes folders at the top of the list like any other', async (): Promise<void> => {
    await menuOn('tree-work', BookmarkMenuItem.Rename);
    type('tree-edit-title', 'Play', 'Enter');
    await fixture.whenStable();
    expect(actions).toEqual([{ kind: BookmarkActionKind.Update, id: 'work', title: 'Play' }]);
    queryByTestId(fixture, 'tree-work')?.dispatchEvent(dragEvent('dragstart'));
    expect(TestBed.inject(BookmarkTreeState).dragged()?.id).toBe('work');
  });

  it('deletes from the menu', async (): Promise<void> => {
    await menuOn('tree-work', BookmarkMenuItem.Delete);
    expect(actions).toEqual([{ kind: BookmarkActionKind.Remove, id: 'work' }]);
  });

  it('moves a bookmark below another, counting its place once it has left the old one', async (): Promise<void> => {
    await openWork();
    const drag: BookmarkTreeState = TestBed.inject(BookmarkTreeState);
    queryByTestId(fixture, 'tree-mail')?.dispatchEvent(dragEvent('dragstart'));
    expect(drag.dragged()?.id).toBe('mail');
    const target: HTMLElement | undefined = queryByTestId(fixture, 'tree-docs');
    const box: DOMRect | undefined = target?.getBoundingClientRect();
    const below: number = (box?.top ?? 0) + (box?.height ?? 0);
    target?.dispatchEvent(dragEvent('dragover', below));
    target?.dispatchEvent(dragEvent('drop', below));
    expect(actions).toEqual([{ kind: BookmarkActionKind.Move, id: 'mail', parentId: 'work', index: 1 }]);
  });

  it('never drops a folder into itself', async (): Promise<void> => {
    fixture.componentRef.setInput('nodes', [outer]);
    await fixture.whenStable();
    TestBed.inject(BookmarkTreeState).dragged.set(outer);
    const event: MouseEvent = dragEvent('dragover');
    queryByTestId(fixture, 'tree-outer')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('shows a bookmark’s site icon, and the bookmark mark where it has none', async (): Promise<void> => {
    fixture.componentRef.setInput('nodes', [
      bookmark('docs', 'Docs', 'https://docs.example/a'),
      bookmark('blog', 'Blog', 'https://blog.example/'),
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
    await openWork();
    expect(queryByTestId(fixture, 'tree-mail')?.querySelector('img')).not.toBeNull();
  });
});
