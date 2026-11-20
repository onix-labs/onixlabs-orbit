import { Injectable, type OnDestroy, type Signal, signal, type WritableSignal } from '@angular/core';

import { Intent } from '../core/intent';
import type { ToastAction } from './toast-action';
import type { ToastMessage } from './toast-message';

/** How long a toast stays, in milliseconds: a little longer when it offers an action. */
const plainDuration: number = 5000;
const actionDuration: number = 8000;
/** The most toasts shown at once; older ones make way. */
const maximum: number = 4;

/**
 * Brief, self-dismissing messages ("Message sent", "Note deleted — Undo"), shown by the
 * `<pebble-toast-host>` in the window's shell:
 *
 * ```ts
 * this.toasts.show('Note deleted', Intent.Neutral, { label: 'Undo', run: () => this.restore(note) });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class PebbleToasts implements OnDestroy {
  /** The toasts showing now, oldest first. */
  public readonly toasts: Signal<ReadonlyArray<ToastMessage>>;

  private readonly showing: WritableSignal<ReadonlyArray<ToastMessage>> = signal<ReadonlyArray<ToastMessage>>([]);
  private readonly timers: Map<number, ReturnType<typeof setTimeout>> = new Map<
    number,
    ReturnType<typeof setTimeout>
  >();
  private nextId: number = 1;

  public constructor() {
    this.toasts = this.showing.asReadonly();
  }

  /**
   * Shows a toast.
   * @param message What happened.
   * @param intent What it means; neutral by default.
   * @param action An optional button, such as "Undo".
   * @param duration How long it stays, in milliseconds; `0` keeps it until dismissed.
   * @returns Returns the toast's id, for {@link dismiss}.
   */
  public show(message: string, intent: Intent = Intent.Neutral, action?: ToastAction, duration?: number): number {
    const id: number = this.nextId++;
    const toast: ToastMessage = { id, message, intent, action };
    this.showing.update((toasts: ReadonlyArray<ToastMessage>): ReadonlyArray<ToastMessage> => {
      const kept: ReadonlyArray<ToastMessage> = toasts.slice(Math.max(0, toasts.length - maximum + 1));
      for (const dropped of toasts.slice(0, toasts.length - kept.length)) {
        this.clearTimer(dropped.id);
      }
      return [...kept, toast];
    });
    const stay: number = duration ?? (action === undefined ? plainDuration : actionDuration);
    if (stay > 0) {
      this.timers.set(
        id,
        setTimeout((): void => {
          this.dismiss(id);
        }, stay),
      );
    }
    return id;
  }

  /**
   * Removes a toast.
   * @param id The toast's id.
   */
  public dismiss(id: number): void {
    this.clearTimer(id);
    this.showing.update((toasts: ReadonlyArray<ToastMessage>): ReadonlyArray<ToastMessage> =>
      toasts.filter((toast: ToastMessage): boolean => toast.id !== id),
    );
  }

  /**
   * Runs a toast's action and removes the toast.
   * @param toast The toast.
   */
  public runAction(toast: ToastMessage): void {
    this.dismiss(toast.id);
    toast.action?.run();
  }

  /** Removes every toast. */
  public clear(): void {
    for (const id of this.timers.keys()) {
      this.clearTimer(id);
    }
    this.showing.set([]);
  }

  public ngOnDestroy(): void {
    this.clear();
  }

  private clearTimer(id: number): void {
    const timer: ReturnType<typeof setTimeout> | undefined = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}
