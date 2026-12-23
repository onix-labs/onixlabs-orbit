import type { AppLogger } from '../../logging/app-logger';
import type { BrowserSessionState } from './browser-session-state';
import type { SavedWindow } from './saved-window';
import type { SessionStore } from './session-store';

const saveDelayMs: number = 1000;
/** Closed windows kept for reopening from the History menu. */
const closedWindowsKept: number = 10;

/**
 * Keeps the session up to date as windows and tabs change, writing at most once a second. Ported
 * from Neo's rules: quitting keeps every window; closing a window forgets it, unless it was the last
 * one (macOS keeps the app running and opens a window again on activation).
 */
export class SessionRecorder {
  private readonly windows: Map<number, SavedWindow> = new Map<number, SavedWindow>();
  private readonly closedWindows: Array<SavedWindow> = [];
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private isQuitting: boolean = false;

  public constructor(
    private readonly store: SessionStore,
    private readonly logger: AppLogger,
  ) {}

  /** A window changed; `id` is any number that stays the same for the window's life. */
  public update(id: number, window: SavedWindow): void {
    if (this.isQuitting) {
      return;
    }
    this.windows.set(id, window);
    this.schedule();
  }

  public closed(id: number): void {
    const window: SavedWindow | undefined = this.windows.get(id);
    if (this.isQuitting || window === undefined || this.windows.size === 1) {
      return;
    }
    this.windows.delete(id);
    // A window whose last tab moved to another window has nothing to reopen.
    if (window.tabs.length === 0) {
      this.schedule();
      return;
    }
    this.closedWindows.push(window);
    this.closedWindows.splice(0, Math.max(0, this.closedWindows.length - closedWindowsKept));
    this.schedule();
  }

  /** Whether a closed window can be reopened. */
  public get hasClosedWindow(): boolean {
    return this.closedWindows.length > 0;
  }

  /**
   * Takes the window closed last, to reopen it.
   * @returns Returns the window, or `undefined` when none was closed.
   */
  public takeClosedWindow(): SavedWindow | undefined {
    const window: SavedWindow | undefined = this.closedWindows.pop();
    if (window !== undefined) {
      this.schedule();
    }
    return window;
  }

  /** Forgets every window of a profile, open or closed, as the profile is deleted. */
  public forgetProfile(profileId: string): void {
    for (const [id, window] of this.windows) {
      if (window.profileId === profileId) {
        this.windows.delete(id);
      }
    }
    const kept: ReadonlyArray<SavedWindow> = this.closedWindows.filter(
      (window: SavedWindow): boolean => window.profileId !== profileId,
    );
    this.closedWindows.splice(0, this.closedWindows.length, ...kept);
    this.schedule();
  }

  /** Starts from the windows closed before the last restart. */
  public restoreClosedWindows(windows: ReadonlyArray<SavedWindow>): void {
    this.closedWindows.splice(0, this.closedWindows.length, ...windows.slice(-closedWindowsKept));
  }

  /** Stops following changes (windows close as the app quits) and writes what was open. */
  public async quit(): Promise<void> {
    this.isQuitting = true;
    await this.flush();
  }

  public async flush(): Promise<void> {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    const state: BrowserSessionState = {
      version: 2,
      windows: [...this.windows.values()],
      closedWindows: [...this.closedWindows],
    };
    try {
      await this.store.save(state);
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not save the session.', error);
    }
  }

  private schedule(): void {
    if (this.timer !== undefined) {
      return;
    }
    this.timer = setTimeout((): void => {
      this.timer = undefined;
      void this.flush();
    }, saveDelayMs);
  }
}
