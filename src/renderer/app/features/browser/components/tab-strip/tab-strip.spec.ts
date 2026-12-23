import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TabStrip } from './tab-strip';

function tab(id: string, title: string, overrides: Partial<TabState> = {}): TabState {
  if (!isTabId(id)) {
    throw new Error(`${id} is not a tab id.`);
  }
  return {
    id,
    url: `https://${title}.example/`,
    title,
    faviconUrl: undefined,
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
    isPinned: false,
    isAudible: false,
    isMuted: false,
    zoomFactor: 1,
    blockedCount: 0,
    internalPage: undefined,
    error: undefined,
    ...overrides,
  };
}

describe('TabStrip', (): void => {
  let fixture: ComponentFixture<TabStrip>;
  const tabs: ReadonlyArray<TabState> = [
    tab('tab-1', 'first'),
    tab('tab-2', 'second', { isAudible: true }),
    tab('tab-3', 'third', { isPinned: true }),
  ];

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TabStrip);
    fixture.componentRef.setInput('tabs', tabs);
    fixture.componentRef.setInput('activeTabId', tabs[0]?.id);
    await fixture.whenStable();
  });

  // jsdom has no drag data, so each drag event carries a stand-in for it.
  function dragEvent(type: string, data: Record<string, string>, dropEffect: string = 'move'): Event {
    const event: Event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', {
      configurable: true,
      value: {
        types: Object.keys(data),
        getData: (kind: string): string => data[kind] ?? '',
        setData: (kind: string, value: string): void => {
          data[kind] = value;
        },
        dropEffect,
        effectAllowed: 'all',
      },
    });
    return event;
  }

  it('takes a tab dragged over from another window, where it is dropped', (): void => {
    const drops: Array<unknown> = [];
    fixture.componentInstance.take.subscribe((drop: unknown): void => {
      drops.push(drop);
    });
    const data: Record<string, string> = { 'application/x-orbit-tab': 'tab-9' };
    queryByTestId(fixture, 'tab-tab-1')?.dispatchEvent(dragEvent('dragover', data));
    queryByTestId(fixture, 'tab-strip')?.dispatchEvent(dragEvent('drop', data));
    // Made-up drag data that names no tab moves nothing.
    queryByTestId(fixture, 'tab-strip')?.dispatchEvent(
      dragEvent('drop', { 'application/x-orbit-tab': 'javascript:1' }),
    );
    expect(drops).toEqual([{ tabId: 'tab-9', index: 0 }]);
  });

  it('opens a web link dropped on the strip in a new tab, and never a file', (): void => {
    const opened: Array<string> = [];
    fixture.componentInstance.openDropped.subscribe((url: string): void => {
      opened.push(url);
    });
    const strip: HTMLElement | undefined = queryByTestId(fixture, 'tab-strip');
    strip?.dispatchEvent(dragEvent('drop', { 'text/uri-list': '# a comment\nhttps://dropped.example/page' }));
    strip?.dispatchEvent(dragEvent('drop', { 'text/uri-list': 'file:///etc/passwd' }));
    strip?.dispatchEvent(dragEvent('drop', { 'text/plain': 'javascript:alert(1)' }));
    expect(opened).toEqual(['https://dropped.example/page']);
  });

  it('hands over files dropped on the strip, not their addresses', (): void => {
    const files: Array<string> = [];
    const links: Array<string> = [];
    fixture.componentInstance.openFile.subscribe((file: File): void => {
      files.push(file.name);
    });
    fixture.componentInstance.openDropped.subscribe((url: string): void => {
      links.push(url);
    });
    const event: Event = dragEvent('drop', {});
    Object.defineProperty(event, 'dataTransfer', {
      value: { files: [new File(['<h1>Hi</h1>'], 'page.html')], getData: (): string => '' },
    });
    queryByTestId(fixture, 'tab-strip')?.dispatchEvent(event);
    expect(files).toEqual(['page.html']);
    expect(links).toEqual([]);
  });

  it('gives a tab dropped outside every window a window of its own', (): void => {
    const started: Array<TabId> = [];
    const outs: Array<unknown> = [];
    fixture.componentInstance.dragStarted.subscribe((id: TabId): void => {
      started.push(id);
    });
    fixture.componentInstance.dragOut.subscribe((out: unknown): void => {
      outs.push(out);
    });
    const strip: HTMLElement | undefined = queryByTestId(fixture, 'tab-tab-2');
    strip?.dispatchEvent(dragEvent('dragstart', {}));
    const end: Event = dragEvent('dragend', {}, 'none');
    Object.defineProperty(end, 'screenX', { value: -500 });
    Object.defineProperty(end, 'screenY', { value: 40 });
    Object.defineProperty(end, 'view', { value: window });
    strip?.dispatchEvent(end);
    expect(started).toEqual(['tab-2']);
    expect(outs).toEqual([{ tabId: 'tab-2', x: -500, y: 40 }]);
  });

  it('marks the active tab as the current page', (): void => {
    const button: Element | null | undefined = queryByTestId(fixture, 'tab-tab-1')?.querySelector('.tab__select');
    expect(button?.getAttribute('aria-current')).toBe('page');
  });

  it('emits activate with the tab id when a tab is clicked', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.activate.subscribe((id: TabId): void => {
      seen.push(id);
    });
    const button: Element | null | undefined = queryByTestId(fixture, 'tab-tab-2')?.querySelector('.tab__select');
    if (button instanceof HTMLElement) {
      button.click();
    }
    expect(seen).toEqual(['tab-2']);
  });

  it('names each close button after its tab, and has none on a pinned tab', (): void => {
    expect(queryByTestId(fixture, 'close-tab-2')?.getAttribute('aria-label')).toBe('Close second');
    expect(queryByTestId(fixture, 'close-tab-3')).toBeUndefined();
  });

  it('shows which tab plays sound, and mutes it', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.toggleMute.subscribe((state: TabState): void => {
      seen.push(state.id);
    });
    expect(queryByTestId(fixture, 'mute-tab-1')).toBeUndefined();
    queryByTestId(fixture, 'mute-tab-2')?.click();
    expect(seen).toEqual(['tab-2']);
  });

  it('asks for a tab’s menu on a right-click', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.menu.subscribe((id: TabId): void => {
      seen.push(id);
    });
    queryByTestId(fixture, 'tab-tab-1')?.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
    expect(seen).toEqual(['tab-1']);
  });

  it('asks for the list of tabs from the chevron, under it', (): void => {
    const anchors: Array<PopupAnchor> = [];
    fixture.componentInstance.allTabs.subscribe((anchor: PopupAnchor): void => {
      anchors.push(anchor);
    });
    queryByTestId(fixture, 'all-tabs')?.click();
    expect(anchors).toHaveLength(1);
  });

  it('hides the close buttons while the tabs are locked', async (): Promise<void> => {
    fixture.componentRef.setInput('isLocked', true);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'close-tab-1')).toBeUndefined();
  });

  it('marks a private window', async (): Promise<void> => {
    fixture.componentRef.setInput('isPrivate', true);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'private-badge')?.textContent).toContain('Private');
  });
});
