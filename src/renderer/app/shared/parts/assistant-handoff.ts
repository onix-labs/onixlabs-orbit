import { Injectable } from '@angular/core';
import type { AttachedItem } from '@shared/ai/attached-item';

/**
 * Carries what the user was looking at from a part's "Ask" button to the assistant, which takes it
 * once as the chip above its question box. It lives in the shell's shared code so parts and the
 * assistant never import each other.
 */
@Injectable({ providedIn: 'root' })
export class AssistantHandoff {
  private pending: AttachedItem | undefined = undefined;

  /**
   * Leaves an item for the assistant to pick up, or clears one left before.
   * @param item The item, or `undefined` when the part has nothing open.
   */
  public offer(item: AttachedItem | undefined): void {
    this.pending = item;
  }

  /**
   * Takes the item left for the assistant, so it is attached once and not again on a later visit.
   * @returns Returns the item, if one was left.
   */
  public take(): AttachedItem | undefined {
    const item: AttachedItem | undefined = this.pending;
    this.pending = undefined;
    return item;
  }
}
