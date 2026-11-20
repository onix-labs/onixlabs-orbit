import type { AppLogger } from '../../logging/app-logger';
import type { BrowserSessionState } from './browser-session-state';
import type { SavedWindow } from './saved-window';
import type { SessionStore } from './session-store';

const saveDelayMs: number = 1000;

/**
 * Keeps the session up to date as windows and tabs change, writing at most once a second. Ported
 * from Neo's rules: quitting keeps every window; closing a window forgets it, unless it was the last
 * one (macOS keeps the app running and opens a window again on activation).
 */
export class SessionRecorder {
  private readonly windows: Map<number, SavedWindow> = new Map<number, SavedWindow>();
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
    if (this.isQuitting || !this.windows.has(id) || this.windows.size === 1) {
      return;
    }
    this.windows.delete(id);
    this.schedule();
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
    const state: BrowserSessionState = { version: 2, windows: [...this.windows.values()] };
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
