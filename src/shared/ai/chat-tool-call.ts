/**
 * A tool the model asked to call: an action's name (`mail.read-message`) or one of the engine's own
 * tools (`assistant.suggest`), and its input.
 */
export interface ChatToolCall {
  readonly id: string;
  readonly name: string;
  readonly input: Readonly<Record<string, unknown>>;
}
