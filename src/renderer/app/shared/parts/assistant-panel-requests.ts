import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

import type { AssistantPanelRequest } from './assistant-panel-request';
import type { PreparedQuestion } from './prepared-question';

/**
 * Carries a part's "Ask" to the assistant's side panel: the shell opens the panel on each one, and
 * the panel takes the request once, choosing the part's agent and attaching what the user had open.
 * It lives in the shell's shared code so parts and the assistant never import each other.
 */
@Injectable({ providedIn: 'root' })
export class AssistantPanelRequests {
  private readonly count: WritableSignal<number> = signal<number>(0);
  private readonly waiting: WritableSignal<AssistantPanelRequest | undefined> = signal<
    AssistantPanelRequest | undefined
  >(undefined);

  /** How many times a part has asked, so the shell can open the panel each time. */
  public readonly asks: Signal<number> = this.count.asReadonly();
  /** The request the panel hasn't taken yet. */
  public readonly pending: Signal<AssistantPanelRequest | undefined> = this.waiting.asReadonly();

  /**
   * Asks for the assistant beside the part.
   * @param part The part, whose agent answers.
   * @param item What the user has open, or `undefined` when nothing is.
   * @param question A question written for the user: sent at once, or left in the box for them to
   * change before sending, as it says.
   */
  public ask(part: OrbitPartName, item: AttachedItem | undefined, question?: PreparedQuestion): void {
    this.waiting.set({ part, item, question });
    this.count.update((count: number): number => count + 1);
  }

  /**
   * Takes the waiting request, so its item is attached once and not again when the panel reopens.
   * @returns Returns the request, if one was waiting.
   */
  public take(): AssistantPanelRequest | undefined {
    const request: AssistantPanelRequest | undefined = this.waiting();
    this.waiting.set(undefined);
    return request;
  }
}
