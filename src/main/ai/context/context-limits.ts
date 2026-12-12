import type { ModelInfo } from '../providers/model-info';
import { contextWindowOf } from './context-window-of';
import { estimateTokens } from './estimate-tokens';

/** Room kept for the answer when the service has not said how long one may be. */
const answerRoom: number = 64_000;

/**
 * How many tokens of conversation may be sent to a model, once its instructions and tools and room
 * for its answer are set aside. The model's window and longest answer come from the service when it
 * reported them, and from Orbit's model catalogue otherwise.
 */
export class ContextLimits {
  /**
   * @param messageLimit A fixed limit for the messages, for tests that push a conversation past a
   * small one; `undefined` works it out from each model's window.
   */
  public constructor(private readonly messageLimit?: number) {}

  public forMessages(model: string, system: string, tools: string, reported?: ModelInfo): number {
    if (this.messageLimit !== undefined) {
      return this.messageLimit;
    }
    const window: number = reported?.contextWindow ?? contextWindowOf(model);
    // Anthropic counts the most an answer may be against the window.
    const answer: number = reported?.maxOutputTokens ?? answerRoom;
    return window - Math.min(answer, Math.floor(window / 2)) - estimateTokens(system) - estimateTokens(tools);
  }
}
