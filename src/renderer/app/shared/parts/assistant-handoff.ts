import { computed, Injectable, type Signal, signal, type WritableSignal } from '@angular/core';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

import type { AssistantRequest } from './assistant-request';

/**
 * Carries what the user was looking at from a part's "Ask" button (or its Translate Page) to the
 * assistant, which takes it once: the item as the chip above its question box, and a prepared
 * question, if any, in the box. It lives in the shell's shared code so parts and the assistant never
 * import each other.
 *
 * A view of the assistant that is already open (beside the page, say) counts itself as a receiver
 * while it shows, and takes a request as it is offered; with none open, the part opens the
 * assistant's page, which takes it as it starts.
 */
@Injectable({ providedIn: 'root' })
export class AssistantHandoff {
  private readonly request: WritableSignal<AssistantRequest | undefined> = signal<AssistantRequest | undefined>(
    undefined,
  );
  private readonly receivers: WritableSignal<number> = signal<number>(0);

  /** The request waiting to be taken, for an open view to watch. */
  public readonly pending: Signal<AssistantRequest | undefined> = this.request.asReadonly();
  /** Whether a view of the assistant is open to take a request as it is offered. */
  public readonly isReceiving: Signal<boolean> = computed<boolean>((): boolean => this.receivers() > 0);

  /**
   * Leaves an item for the assistant to pick up, or clears one left before.
   * @param item The item, or `undefined` when the part has nothing open.
   * @param question A question written for the user, which they can change before sending.
   * @param part The agent to ask, when the part chooses it.
   */
  public offer(item: AttachedItem | undefined, question?: string, part?: OrbitPartName): void {
    this.request.set(item === undefined && question === undefined ? undefined : { item, question, part });
  }

  /**
   * Takes the item left for the assistant, so it is attached once and not again on a later visit.
   * Any question left with it is dropped; {@link takeRequest} takes both.
   * @returns Returns the item, if one was left.
   */
  public take(): AttachedItem | undefined {
    return this.takeRequest()?.item;
  }

  /**
   * Takes everything left for the assistant, once.
   * @returns Returns the request, if one was left.
   */
  public takeRequest(): AssistantRequest | undefined {
    const request: AssistantRequest | undefined = this.request();
    this.request.set(undefined);
    return request;
  }

  /** Counts an open view of the assistant, until {@link closeReceiver}. */
  public openReceiver(): void {
    this.receivers.update((count: number): number => count + 1);
  }

  public closeReceiver(): void {
    this.receivers.update((count: number): number => Math.max(0, count - 1));
  }
}
