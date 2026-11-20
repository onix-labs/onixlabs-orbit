import { browserStateChangedContract } from '@shared/ipc/contracts/browser-state-changed-contract';
import type { BrowserState } from '@shared/browser/browser-state';
import { BrowserWindow, type Session } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppLogger } from '../logging/app-logger';
import { ElectronPageViewFactory } from './electron-page-view-factory';
import type { TabIdSource } from './tab-id-source';
import { TabManager } from './tab-manager';

/**
 * Finds the tabs of the window a request came from, creating them the first time that window asks.
 */
export class BrowserWindows {
  private readonly managers: Map<number, TabManager> = new Map<number, TabManager>();

  public constructor(
    private readonly session: Session,
    private readonly ids: TabIdSource,
    private readonly homePage: () => string,
    private readonly searchUrl: string,
    private readonly events: EventPublisher,
    private readonly logger: AppLogger,
  ) {}

  public forSender(senderId: number): TabManager {
    const existing: TabManager | undefined = this.managers.get(senderId);
    if (existing !== undefined) {
      return existing;
    }
    const window: BrowserWindow | undefined = BrowserWindow.getAllWindows().find(
      (candidate: BrowserWindow): boolean => candidate.webContents.id === senderId,
    );
    if (window === undefined) {
      throw new Error('The request did not come from a window.');
    }
    const manager: TabManager = new TabManager(
      new ElectronPageViewFactory(window, this.session, this.logger),
      this.ids,
      this.homePage,
      this.searchUrl,
      (state: BrowserState): void => {
        this.events.publishTo(browserStateChangedContract, senderId, state);
      },
    );
    this.managers.set(senderId, manager);
    window.once('closed', (): void => {
      manager.dispose();
      this.managers.delete(senderId);
    });
    return manager;
  }
}
