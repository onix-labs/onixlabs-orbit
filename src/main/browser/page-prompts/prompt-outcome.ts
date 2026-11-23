/**
 * What the user did with a prompt a page caused.
 */
export interface PromptOutcome<TValue> {
  /** The answer, or `undefined` when the user cancelled or dismissed the prompt. */
  readonly value: TValue | undefined;
  /** Whether the user chose "Stop this page asking". */
  readonly stop: boolean;
}
