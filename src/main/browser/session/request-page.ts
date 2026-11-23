/**
 * A request as Electron's `webRequest` reports it, as far as {@link requestPage} reads it.
 */
export interface PageRequest {
  readonly url: string;
  readonly resourceType: string;
  readonly webContents?: { getURL(): string } | undefined;
  /** The frame that asked: `null` once it has gone, and absent when no frame did (a worker's request). */
  readonly frame?: RequestFrame | null | undefined;
}

/**
 * The frame a request comes from, as far as {@link requestPage} reads it.
 */
export interface RequestFrame {
  readonly url: string;
  /** Whether the tab has moved on from the frame's page, or the page removed the frame. */
  readonly detached: boolean;
  readonly top: { readonly url: string } | null;
}

/**
 * The page a request is for.
 */
export interface RequestPage {
  readonly url: string;
  /** The address the tab shows now, which is another page's once the one that asked has been left. */
  readonly tabUrl: string;
  /** Whether the page that asked is still the one in the tab. */
  readonly isShowing: boolean;
}

/**
 * Finds the page a request is for. A page may still send requests (pings, mostly) as it is left,
 * when the tab already has the next page's address; those belong to the page that sent them.
 * @param request The request.
 * @returns Returns the page. Without a live frame to ask, it is the tab's own.
 */
export function requestPage(request: PageRequest): RequestPage {
  if (request.resourceType === 'mainFrame') {
    return { url: request.url, tabUrl: request.url, isShowing: true };
  }
  const tabUrl: string = request.webContents?.getURL() ?? request.url;
  const isShowing: boolean = request.frame === undefined;
  try {
    const frame: RequestFrame | null | undefined = request.frame;
    if (frame !== undefined && frame !== null) {
      const frameUrl: string = frame.top?.url ?? frame.url;
      return { url: frameUrl === '' ? tabUrl : frameUrl, tabUrl, isShowing: !frame.detached };
    }
  } catch {
    // A frame can go between the request and these lines, and reading it then throws.
    return { url: tabUrl, tabUrl, isShowing: false };
  }
  return { url: tabUrl, tabUrl, isShowing };
}
