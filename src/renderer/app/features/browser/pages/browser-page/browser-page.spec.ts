import { OverlayContainer } from '@angular/cdk/overlay';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { ShellCommand } from '@shared/browser/shell-command';
import type { TabId } from '@shared/browser/tab-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AssistantHandoff } from '../../../../shared/parts/assistant-handoff';
import type { AssistantRequest } from '../../../../shared/parts/assistant-request';
import { TitleStripSlot } from '../../../../shell/title-strip-slot';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { BookmarksState } from '../../services/bookmarks-state';
import { BrowserLayoutState } from '../../services/browser-layout-state';
import { BrowserStore } from '../../services/browser-store';
import { BrowsingHistory } from '../../services/browsing-history';
import { SitePermissionsState } from '../../services/site-permissions-state';
import { BrowserPage } from './browser-page';

describe('BrowserPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BrowserPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.layout = { sidePanelWidth: 300, showsTabs: true, showsBookmarks: false };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'assistant', children: [] }]),
        { provide: OrbitBridge, useValue: bridge },
        BrowserStore,
        BookmarksState,
        BrowserLayoutState,
        BrowsingHistory,
        SitePermissionsState,
      ],
    });
    fixture = TestBed.createComponent(BrowserPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  it('shows the address of the first tab', (): void => {
    expect(queryInputByTestId(fixture, 'address')?.value).toBe('https://duckduckgo.com/');
  });

  it('hides the page while one of the window’s overlays is open over it', async (): Promise<void> => {
    expect(bridge.browser.lastBounds).toMatchObject({ isVisible: true });
    const container: HTMLElement = TestBed.inject(OverlayContainer).getContainerElement();
    const pane: HTMLElement = document.createElement('div');
    pane.className = 'cdk-overlay-pane pebble-popover-pane';
    pane.append(document.createElement('section'));
    container.append(pane);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    expect(bridge.browser.lastBounds).toMatchObject({ isVisible: false });
    pane.remove();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    expect(bridge.browser.lastBounds).toMatchObject({ isVisible: true });
  });

  it('hands its tabs to the window’s title strip', (): void => {
    expect(TestBed.inject(TitleStripSlot).portal()).toBeDefined();
  });

  it('draws the new tab page in the page’s place', async (): Promise<void> => {
    await bridge.browser.newTab({});
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'new-tab-page')).toBeDefined();
  });

  it('draws Orbit’s history page for orbit://history', async (): Promise<void> => {
    const tabId: TabId | undefined = (await bridge.browser.getState()).activeTabId;
    if (tabId === undefined) {
      throw new Error('No tab.');
    }
    await bridge.browser.navigate({ tabId, input: 'orbit://history' });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'history-page')).toBeDefined();
  });

  it('opens the find bar when the menu asks', async (): Promise<void> => {
    bridge.browser.sendShellCommand({ command: ShellCommand.Find });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'find-bar')).toBeDefined();
  });

  it('hands the page to the assistant with a question for its translation, when the menu asks', async (): Promise<void> => {
    bridge.browser.sendShellCommand({ command: ShellCommand.TranslatePage });
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/assistant?agent=browser');
    const request: AssistantRequest | undefined = TestBed.inject(AssistantHandoff).takeRequest();
    expect(request?.item).toMatchObject({ kind: AttachmentKind.Page });
    expect(request?.question).toMatch(/^Translate this page into .+\. Keep its headings and lists/);
    expect(request?.part).toBe(OrbitPartName.Browser);
  });

  it('does not translate again when the browser comes back after the assistant', async (): Promise<void> => {
    bridge.browser.sendShellCommand({ command: ShellCommand.TranslatePage });
    await fixture.whenStable();
    const handoff: AssistantHandoff = TestBed.inject(AssistantHandoff);
    handoff.takeRequest();
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    fixture.destroy();

    const again: ComponentFixture<BrowserPage> = TestBed.createComponent(BrowserPage);
    await again.whenStable();
    await again.whenStable();

    expect(router.url).toBe('/');
    expect(handoff.pending()).toBeUndefined();
  });

  it('leaves the translation to an assistant already open beside the page', async (): Promise<void> => {
    const handoff: AssistantHandoff = TestBed.inject(AssistantHandoff);
    handoff.openReceiver();

    bridge.browser.sendShellCommand({ command: ShellCommand.TranslatePage });
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/');
    expect(handoff.pending()?.question).toContain('Translate this page');
  });

  it('closes the find bar the menu opened, and keeps it closed', async (): Promise<void> => {
    bridge.browser.sendShellCommand({ command: ShellCommand.Find });
    await fixture.whenStable();
    queryByTestId(fixture, 'find-close')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'find-bar')).toBeUndefined();
  });

  it('opens and closes the side panel', async (): Promise<void> => {
    queryByTestId(fixture, 'side-panel-toggle')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-panel')).toBeDefined();
    queryByTestId(fixture, 'side-panel-toggle')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-panel')).toBeUndefined();
  });

  it('opens the side panel as wide as it was left, folded as it was, and keeps changes', async (): Promise<void> => {
    queryByTestId(fixture, 'side-panel-toggle')?.click();
    await fixture.whenStable();
    const divider: HTMLElement | null | undefined = queryByTestId(fixture, 'side-panel-split')?.querySelector(
      '[role="separator"]',
    );
    expect(divider?.getAttribute('aria-valuenow')).toBe('300');
    expect(queryByTestId(fixture, 'side-panel-bookmarks-toggle')?.getAttribute('aria-expanded')).toBe('false');
    divider?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    queryByTestId(fixture, 'side-panel-tabs-toggle')?.click();
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 400);
    });
    expect(bridge.browser.layout).toEqual({ sidePanelWidth: 316, showsTabs: false, showsBookmarks: false });
  });

  it('keeps the side panel as it is while the layout is locked', async (): Promise<void> => {
    await bridge.browser.setWindowLock({ keepOnTop: false, pinInPlace: false, lockTabs: false, lockLayout: true });
    await fixture.whenStable();
    queryByTestId(fixture, 'side-panel-toggle')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-panel')).toBeUndefined();
  });

  it('hides the page when the browser goes away', (): void => {
    fixture.destroy();
    expect(bridge.browser.lastBounds?.isVisible).toBe(false);
  });
});
