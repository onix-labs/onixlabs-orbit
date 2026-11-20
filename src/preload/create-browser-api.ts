import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserStateListener } from '@shared/browser/browser-state-listener';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabRequest } from '@shared/browser/tab-request';
import type { BrowserApi } from '@shared/ipc/browser-api';
import { activateTabContract } from '@shared/ipc/contracts/activate-tab-contract';
import { browserStateChangedContract } from '@shared/ipc/contracts/browser-state-changed-contract';
import { closeTabContract } from '@shared/ipc/contracts/close-tab-contract';
import { getBrowserStateContract } from '@shared/ipc/contracts/get-browser-state-contract';
import { navigateContract } from '@shared/ipc/contracts/navigate-contract';
import { newTabContract } from '@shared/ipc/contracts/new-tab-contract';
import { runTabCommandContract } from '@shared/ipc/contracts/run-tab-command-contract';
import { setPageBoundsContract } from '@shared/ipc/contracts/set-page-bounds-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the browser part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createBrowserApi(port: IpcRendererPort): BrowserApi {
  const getBrowserState: Invoker<undefined, BrowserState> = createInvoker(port, getBrowserStateContract);
  const newTab: Invoker<NewTabRequest, BrowserState> = createInvoker(port, newTabContract);
  const closeTab: Invoker<TabRequest, BrowserState> = createInvoker(port, closeTabContract);
  const activateTab: Invoker<TabRequest, BrowserState> = createInvoker(port, activateTabContract);
  const navigate: Invoker<NavigateRequest, BrowserState> = createInvoker(port, navigateContract);
  const runCommand: Invoker<TabCommandRequest, BrowserState> = createInvoker(port, runTabCommandContract);
  const setPageBounds: Invoker<PageBounds, BrowserState> = createInvoker(port, setPageBoundsContract);
  const onBrowserStateChanged: Subscriber<BrowserState> = createSubscriber(port, browserStateChangedContract);
  return {
    getState: async (): Promise<BrowserState> => getBrowserState(undefined),
    newTab: async (request: NewTabRequest): Promise<BrowserState> => newTab(request),
    closeTab: async (request: TabRequest): Promise<BrowserState> => closeTab(request),
    activateTab: async (request: TabRequest): Promise<BrowserState> => activateTab(request),
    navigate: async (request: NavigateRequest): Promise<BrowserState> => navigate(request),
    runCommand: async (request: TabCommandRequest): Promise<BrowserState> => runCommand(request),
    setPageBounds: async (bounds: PageBounds): Promise<BrowserState> => setPageBounds(bounds),
    onStateChanged: (listener: BrowserStateListener): Unsubscribe => onBrowserStateChanged(listener),
  };
}
