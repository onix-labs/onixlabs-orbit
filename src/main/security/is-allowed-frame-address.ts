const frameDocuments: ReadonlySet<string> = new Set<string>(['about:srcdoc', 'about:blank']);

/**
 * Whether a frame inside one of Orbit's own windows may go to an address. Orbit's frames (an
 * email's body) are written in place and never navigate; anything else, such as a link in an email
 * trying to load a site inside Orbit's window, is refused.
 * @param url Where the frame would go.
 * @param trustedOrigins Orbit's own origins.
 * @returns Returns `true` for a frame's own document or one of Orbit's pages.
 */
export function isAllowedFrameAddress(url: string, trustedOrigins: ReadonlyArray<string>): boolean {
  if (frameDocuments.has(url)) {
    return true;
  }
  try {
    const parsed: URL = new URL(url);
    return trustedOrigins.includes(`${parsed.protocol}//${parsed.host}`);
  } catch {
    return false;
  }
}
