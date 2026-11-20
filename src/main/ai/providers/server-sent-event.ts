/**
 * One server-sent event: its name (`message` when the server gave none) and its data.
 */
export interface ServerSentEvent {
  readonly event: string;
  readonly data: string;
}
