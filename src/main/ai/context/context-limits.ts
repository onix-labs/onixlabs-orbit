import { contextWindowOf } from './context-window-of';
import { estimateTokens } from './estimate-tokens';

/** Room kept for the answer: Anthropic counts the most an answer may be against the window. */
const answerRoom: number = 64_000;

/**
 * How many tokens of conversation may be sent to a model, once its instructions and tools and room
 * for its answer are set aside.
 */
export class ContextLimits {
  /**
   * @param messageLimit A fixed limit for the messages, for tests that push a conversation past a
   * small one; `undefined` works it out from each model's window.
   */
  public constructor(private readonly messageLimit?: number) {}

  public forMessages(model: string, system: string, tools: string): number {
    if (this.messageLimit !== undefined) {
      return this.messageLimit;
    }
    const window: number = contextWindowOf(model);
    return window - Math.min(answerRoom, Math.floor(window / 2)) - estimateTokens(system) - estimateTokens(tools);
  }
}
