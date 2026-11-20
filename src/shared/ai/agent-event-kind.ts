/**
 * What an agent event says.
 */
export enum AgentEventKind {
  RunStarted = 'run-started',
  /** A piece of the assistant's answer. */
  Text = 'text',
  ToolStarted = 'tool-started',
  ToolFinished = 'tool-finished',
  RunFinished = 'run-finished',
}
