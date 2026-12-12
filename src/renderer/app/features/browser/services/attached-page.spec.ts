import { AttachmentKind } from '@shared/ai/attachment-kind';
import { InternalPage } from '@shared/browser/internal-page';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { describe, expect, it } from 'vitest';

import { attachedPage } from './attached-page';

function tab(title: string, internalPage?: InternalPage): TabState {
  const id: string = 'tab-1';
  if (!isTabId(id)) {
    throw new Error('Not a tab id.');
  }
  return {
    id,
    url: 'https://onixlabs.io/',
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
    internalPage,
    error: undefined,
  };
}

describe('attachedPage', (): void => {
  it('attaches the web page on screen by its tab', (): void => {
    expect(attachedPage(tab('ONIXLabs'))).toEqual({
      kind: AttachmentKind.Page,
      id: 'tab-1',
      accountId: undefined,
      title: 'ONIXLabs',
    });
  });

  it('names an untitled page by its address', (): void => {
    expect(attachedPage(tab(''))?.title).toBe('https://onixlabs.io/');
  });

  it('attaches nothing for Orbit’s own pages or no tab', (): void => {
    expect(attachedPage(tab('New tab', InternalPage.NewTab))).toBeUndefined();
    expect(attachedPage(undefined)).toBeUndefined();
  });
});
