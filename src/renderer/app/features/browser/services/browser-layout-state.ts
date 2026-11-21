import { Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import type { BrowserLayout } from '@shared/browser/browser-layout';
import { defaultBrowserLayout } from '@shared/browser/default-browser-layout';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

// Dragging the divider changes the width many times a second; it is kept once it settles.
const saveDelayMs: number = 300;

/**
 * How the browser's side panel is laid out (its width and folded sections), read when the browser
 * opens and kept by the main process across restarts.
 */
@Injectable()
export class BrowserLayoutState implements OnDestroy {
  private readonly current: WritableSignal<BrowserLayout> = signal<BrowserLayout>(defaultBrowserLayout);
  private saveTimer: ReturnType<typeof setTimeout> | undefined = undefined;

  public readonly layout: Signal<BrowserLayout> = this.current.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    this.current.set(await this.bridge.browser.getLayout());
  }

  /**
   * Changes the layout at once on screen, and keeps it shortly after.
   * @param change What changes.
   */
  public update(change: Partial<BrowserLayout>): void {
    this.current.set({ ...this.current(), ...change });
    if (this.saveTimer !== undefined) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = setTimeout((): void => {
      this.saveTimer = undefined;
      void this.save();
    }, saveDelayMs);
  }

  public ngOnDestroy(): void {
    // A change still waiting is kept as the browser goes.
    if (this.saveTimer !== undefined) {
      clearTimeout(this.saveTimer);
      this.saveTimer = undefined;
      void this.save();
    }
  }

  private async save(): Promise<void> {
    try {
      await this.bridge.browser.updateLayout(this.current());
    } catch {
      // Not kept this time; the panel still shows as the user left it, and the next change tries again.
    }
  }
}
