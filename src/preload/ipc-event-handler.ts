/**
 * Receives the raw payload of an event. Untrusted until checked.
 */
export type IpcEventHandler = (payload: unknown) => void;
