import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';

/**
 * Whether the assistant still offers its first-run setup. It is offered whenever no AI is
 * connected, until the user leaves it; then, for the rest of the session, only when they ask.
 */
@Injectable({ providedIn: 'root' })
export class SetupOffer {
  private readonly closed: WritableSignal<boolean> = signal<boolean>(false);

  public readonly isClosed: Signal<boolean> = this.closed.asReadonly();

  public close(): void {
    this.closed.set(true);
  }

  public reopen(): void {
    this.closed.set(false);
  }
}
