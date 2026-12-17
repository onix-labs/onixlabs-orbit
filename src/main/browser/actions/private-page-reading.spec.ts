import type { ActionSummary } from '@shared/actions/action-summary';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { ReadTextRequest } from '@shared/browser/read-text-request';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import { PageTextReader } from '../page-text/page-text-reader';
import { PageTextSender } from '../page-text/page-text-sender';
import { tabIdOf } from '../testing/tab-id-of';
import { BrowserActionTarget } from './browser-action-target';
import type { BrowserTabSummary } from './browser-tab-summary';
import { PrivatePageReading } from './private-page-reading';
import type { ReadPageResult } from './read-page-result';

// One private window's tab, found by its id and never listed.
class PrivateTarget extends BrowserActionTarget {
  public readonly tab: TabState = {
    id: tabIdOf('tab-5'),
    url: 'https://private.example/',
    title: 'Les comètes',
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
  };

  public listTabs(): ReadonlyArray<BrowserTabSummary> {
    return [];
  }

  public findTab(tabId: TabId): TabState | undefined {
    return tabId === this.tab.id ? this.tab : undefined;
  }

  public async openTab(): Promise<TabId | undefined> {
    return Promise.resolve(undefined);
  }

  public closeTab(): boolean {
    return false;
  }

  public contentsOf(tabId: TabId): number | undefined {
    return tabId === this.tab.id ? 7 : undefined;
  }
}

class EchoSender extends PageTextSender {
  public reader: PageTextReader | undefined = undefined;

  public send(contentsId: number, request: ReadTextRequest): boolean {
    queueMicrotask((): void => {
      this.reader?.receive(
        { token: request.token, text: 'Les comètes sont des corps glacés.', isTruncated: false },
        { senderId: contentsId, frameUrl: 'https://private.example/', isTopFrame: true },
      );
    });
    return true;
  }
}

describe('PrivatePageReading', (): void => {
  let registry: ActionRegistry;

  beforeEach((): void => {
    registry = new ActionRegistry();
    const sender: EchoSender = new EchoSender();
    const reader: PageTextReader = new PageTextReader(sender, (): string => 'token-0123456789abcdef');
    sender.reader = reader;
    new PrivatePageReading(new PrivateTarget(), reader).register(registry);
  });

  it('is out of agents’ reach: not listed, not found by name', (): void => {
    expect(registry.list().map((summary: ActionSummary): string => summary.name)).toEqual([]);
    expect(registry.get('browser.read-private-page')).toBeUndefined();
  });

  it('reads a private window’s page for Orbit, as untrusted text', async (): Promise<void> => {
    const read: unknown = await registry.internal('browser.read-private-page')?.invoke({ tabId: 'tab-5' });

    expect(read).toEqual({
      tabId: 'tab-5',
      url: 'https://private.example/',
      title: 'Les comètes',
      text: 'Les comètes sont des corps glacés.',
      isTruncated: false,
      isUntrusted: true,
    } satisfies ReadPageResult);
  });

  it('reads no tab but the private windows’', async (): Promise<void> => {
    await expect(registry.internal('browser.read-private-page')?.invoke({ tabId: 'tab-1' })).rejects.toThrow(
      'There is no such tab.',
    );
  });
});
