/**
 * Why the model stopped answering.
 */
export enum ModelFinishReason {
  EndTurn = 'end-turn',
  ToolUse = 'tool-use',
  MaxTokens = 'max-tokens',
  Refusal = 'refusal',
  Other = 'other',
}
