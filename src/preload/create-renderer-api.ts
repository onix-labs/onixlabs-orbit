import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserStateListener } from '@shared/browser/browser-state-listener';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabRequest } from '@shared/browser/tab-request';
import { activateTabContract } from '@shared/ipc/contracts/activate-tab-contract';
import { browserStateChangedContract } from '@shared/ipc/contracts/browser-state-changed-contract';
import { closeTabContract } from '@shared/ipc/contracts/close-tab-contract';
import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { getBrowserStateContract } from '@shared/ipc/contracts/get-browser-state-contract';
import { navigateContract } from '@shared/ipc/contracts/navigate-contract';
import { newTabContract } from '@shared/ipc/contracts/new-tab-contract';
import { runTabCommandContract } from '@shared/ipc/contracts/run-tab-command-contract';
import { setPageBoundsContract } from '@shared/ipc/contracts/set-page-bounds-contract';
import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import { settingsChangedContract } from '@shared/ipc/contracts/settings-changed-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { RendererApi } from '@shared/ipc/renderer-api';
import type { SettingsChangedListener } from '@shared/ipc/settings-changed-listener';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AppInfo } from '@shared/models/app-info';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the API the preload exposes as `window.orbit`: one method per contract, and nothing else.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createRendererApi(port: IpcRendererPort): RendererApi {
  const getInfo: Invoker<undefined, AppInfo> = createInvoker(port, getAppInfoContract);
  const openExternal: Invoker<ExternalUrlRequest, boolean> = createInvoker(port, openExternalContract);
  const getSettings: Invoker<undefined, OrbitSettings> = createInvoker(port, getSettingsContract);
  const updateSettings: Invoker<SettingsUpdate, OrbitSettings> = createInvoker(port, updateSettingsContract);
  const onSettingsChanged: Subscriber<OrbitSettings> = createSubscriber(port, settingsChangedContract);
  const getBrowserState: Invoker<undefined, BrowserState> = createInvoker(port, getBrowserStateContract);
  const newTab: Invoker<NewTabRequest, BrowserState> = createInvoker(port, newTabContract);
  const closeTab: Invoker<TabRequest, BrowserState> = createInvoker(port, closeTabContract);
  const activateTab: Invoker<TabRequest, BrowserState> = createInvoker(port, activateTabContract);
  const navigate: Invoker<NavigateRequest, BrowserState> = createInvoker(port, navigateContract);
  const runCommand: Invoker<TabCommandRequest, BrowserState> = createInvoker(port, runTabCommandContract);
  const setPageBounds: Invoker<PageBounds, BrowserState> = createInvoker(port, setPageBoundsContract);
  const onBrowserStateChanged: Subscriber<BrowserState> = createSubscriber(port, browserStateChangedContract);
  return {
    app: {
      getInfo: async (): Promise<AppInfo> => getInfo(undefined),
      openExternal: async (request: ExternalUrlRequest): Promise<boolean> => openExternal(request),
    },
    browser: {
      getState: async (): Promise<BrowserState> => getBrowserState(undefined),
      newTab: async (request: NewTabRequest): Promise<BrowserState> => newTab(request),
      closeTab: async (request: TabRequest): Promise<BrowserState> => closeTab(request),
      activateTab: async (request: TabRequest): Promise<BrowserState> => activateTab(request),
      navigate: async (request: NavigateRequest): Promise<BrowserState> => navigate(request),
      runCommand: async (request: TabCommandRequest): Promise<BrowserState> => runCommand(request),
      setPageBounds: async (bounds: PageBounds): Promise<BrowserState> => setPageBounds(bounds),
      onStateChanged: (listener: BrowserStateListener): Unsubscribe => onBrowserStateChanged(listener),
    },
    settings: {
      get: async (): Promise<OrbitSettings> => getSettings(undefined),
      update: async (update: SettingsUpdate): Promise<OrbitSettings> => updateSettings(update),
      onChanged: (listener: SettingsChangedListener): Unsubscribe => onSettingsChanged(listener),
    },
  };
}
