/**
 * What a streamed model event carries.
 */
export enum ModelStreamEventKind {
  Text = 'text',
  ToolCall = 'tool-call',
  Usage = 'usage',
  Replay = 'replay',
  Finish = 'finish',
}
