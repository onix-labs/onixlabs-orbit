/**
 * Receives a link another app (or the system) handed to Orbit, for a scheme a part takes.
 */
export type IncomingLinkHandler = (url: string) => void;
