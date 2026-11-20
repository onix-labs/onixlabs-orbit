/**
 * How a tool call ended.
 */
export enum ToolCallStatus {
  Succeeded = 'succeeded',
  Failed = 'failed',
  Denied = 'denied',
  TimedOut = 'timed-out',
  Blocked = 'blocked',
  Stopped = 'stopped',
}
