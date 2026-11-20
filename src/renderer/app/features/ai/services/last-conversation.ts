import { Injectable } from '@angular/core';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';

/**
 * The agent and conversation the window last showed in the assistant, so going to another part
 * and back (from the side strip) opens them again rather than a blank chat with the browser agent.
 */
@Injectable({ providedIn: 'root' })
export class LastConversation {
  private lastPart: OrbitPartName = OrbitPartName.Browser;
  private lastId: ConversationId | undefined = undefined;

  /** The agent last shown. */
  public get part(): OrbitPartName {
    return this.lastPart;
  }

  /**
   * The conversation last open with an agent.
   * @param part The agent.
   * @returns Returns the conversation, if the agent was the one last shown and one was open.
   */
  public conversationOf(part: OrbitPartName): ConversationId | undefined {
    return part === this.lastPart ? this.lastId : undefined;
  }

  /**
   * Remembers what the assistant shows now.
   * @param part The agent.
   * @param id The open conversation, if any.
   */
  public remember(part: OrbitPartName, id: ConversationId | undefined): void {
    this.lastPart = part;
    this.lastId = id;
  }
}
