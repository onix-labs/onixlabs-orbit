/**
 * Sends a web request, as `fetch` does.
 */
export type FetchFunction = (url: string, options: RequestInit) => Promise<Response>;
