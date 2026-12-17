import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';

/**
 * Whether the user agreed, in this private window, that what they ask (and any page attached) goes
 * to the AI service the agent uses. Asked the first time only; each window is its own page, so this
 * lasts as long as the window does, and a new private window asks again.
 */
@Injectable({ providedIn: 'root' })
export class PrivateSharingConsent {
  private readonly given: WritableSignal<boolean> = signal<boolean>(false);

  public readonly isGiven: Signal<boolean> = this.given.asReadonly();

  public give(): void {
    this.given.set(true);
  }
}
