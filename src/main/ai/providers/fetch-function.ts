/**
 * `fetch`, injected so providers are tested against scripted responses instead of the network.
 */
export type FetchFunction = (url: string, init: RequestInit) => Promise<Response>;
