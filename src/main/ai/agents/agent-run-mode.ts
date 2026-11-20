/**
 * Why an agent is running.
 */
export enum AgentRunMode {
  /** The user asked it something and is watching. */
  Chat = 'chat',
  /** Something happened in its part. It may only read, and proposes everything else. */
  Wake = 'wake',
}
