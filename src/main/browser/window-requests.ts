import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';

import type { SavedWindow } from './session/saved-window';
import type { WindowRequest } from './window-request';

const ordinaryWindow: WindowRequest = {
  isPrivate: false,
  profileId: defaultProfileId,
  url: undefined,
  saved: undefined,
};

/**
 * Keeps what each browser window was opened for, by the window's id, from the moment the window is
 * made until it first asks for its tabs. Each request is tied to its own window, so two windows
 * opened close together (or one opened while the last session is restored) never swap their
 * address or privacy.
 *
 * The last session's windows go only to the window the app opens at launch and to the windows
 * opened to restore them: a window another part opens (mail, the calendar, a docked app) never
 * takes one.
 */
export class WindowRequests {
  private readonly byWindow: Map<number, WindowRequest> = new Map<number, WindowRequest>();
  private readonly queue: Array<SavedWindow> = [];
  private hasAdopted: boolean = false;

  /**
   * @param saved The last session's windows, in order.
   */
  public start(saved: ReadonlyArray<SavedWindow>): void {
    this.queue.splice(0, this.queue.length, ...saved);
  }

  /** Whether windows of the last session are still waiting to be opened. */
  public get hasSavedWindows(): boolean {
    return this.queue.length > 0;
  }

  /**
   * Takes the next of the last session's windows, for a window opened to restore it.
   * @returns Returns the window, or `undefined` when none are left.
   */
  public nextSaved(): SavedWindow | undefined {
    return this.queue.shift();
  }

  /**
   * Ties a request to the window made for it, before the window is announced.
   * @param windowId The id of the window's page.
   * @param request What it was opened for.
   */
  public prepare(windowId: number, request: WindowRequest): void {
    this.byWindow.set(windowId, request);
  }

  /**
   * Settles what a window that has just opened is for. A window nobody prepared is ordinary; the
   * first such window, the one the app opens at launch, restores the last session's first window.
   * @param windowId The id of the window's page.
   * @returns Returns what the window is for.
   */
  public adopt(windowId: number): WindowRequest {
    const isFirst: boolean = !this.hasAdopted;
    this.hasAdopted = true;
    const prepared: WindowRequest | undefined = this.byWindow.get(windowId);
    if (prepared !== undefined) {
      return prepared;
    }
    const saved: SavedWindow | undefined = isFirst ? this.queue.shift() : undefined;
    const request: WindowRequest =
      saved === undefined
        ? ordinaryWindow
        : { ...ordinaryWindow, profileId: saved.profileId ?? defaultProfileId, saved };
    this.byWindow.set(windowId, request);
    return request;
  }

  /** The profile a window that hasn't asked for its tabs yet is for, or `undefined` for an unknown one. */
  public profileOf(windowId: number): string | undefined {
    return this.byWindow.get(windowId)?.profileId;
  }

  /** Drops the windows of a deleted profile that are still waiting to be opened. */
  public forgetProfile(profileId: string): void {
    this.queue.splice(
      0,
      this.queue.length,
      ...this.queue.filter((saved: SavedWindow): boolean => saved.profileId !== profileId),
    );
  }

  /**
   * Hands over what a window is for once, as its tabs are made, and forgets it.
   * @param windowId The id of the window's page.
   * @returns Returns the request; an unknown window is ordinary.
   */
  public take(windowId: number): WindowRequest {
    const request: WindowRequest = this.byWindow.get(windowId) ?? ordinaryWindow;
    this.byWindow.delete(windowId);
    return request;
  }

  /** Forgets a window that closed before it asked for its tabs. */
  public forget(windowId: number): void {
    this.byWindow.delete(windowId);
  }
}
