import type { Portal } from '@angular/cdk/portal';
import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';

/**
 * The window's title strip, which a part may fill while it shows: the browser puts its tabs there.
 * Only one part shows at a time, so the last to claim it has it until it lets go.
 */
@Injectable({ providedIn: 'root' })
export class TitleStripSlot {
  private readonly current: WritableSignal<Portal<unknown> | undefined> = signal<Portal<unknown> | undefined>(
    undefined,
  );

  public readonly portal: Signal<Portal<unknown> | undefined> = this.current.asReadonly();

  public claim(portal: Portal<unknown>): void {
    this.current.set(portal);
  }

  /**
   * Gives the title strip back, if this portal still has it.
   * @param portal The portal that claimed it.
   */
  public release(portal: Portal<unknown>): void {
    if (this.current() === portal) {
      this.current.set(undefined);
    }
  }
}
