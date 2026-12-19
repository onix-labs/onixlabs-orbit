/** Large enough for a 256-pixel PNG, as the tab strip's icons allow; anything bigger is not an icon. */
const maxIconDataLength: number = 400_000;

/** The longest `https:` icon address Orbit keeps. */
const maxIconUrlLength: number = 2048;

// Picture types only: an <img> never runs a picture's scripts, SVG's included.
const dataIcon: RegExp = /^data:image\/(?:png|jpeg|gif|webp|avif|x-icon|vnd\.microsoft\.icon|svg\+xml)[;,]/i;

/**
 * Whether a page's icon may be shown in the media player: what the tab strip shows, an `https:`
 * address or a picture embedded in the page no larger than an icon needs.
 * @param url The icon's address.
 * @returns Returns `true` when Orbit may show it.
 */
export function isAcceptablePageIconUrl(url: string): boolean {
  if (url.startsWith('data:')) {
    return url.length <= maxIconDataLength && dataIcon.test(url);
  }
  if (url.length > maxIconUrlLength) {
    return false;
  }
  try {
    const parsed: URL = new URL(url);
    return parsed.protocol === 'https:' && parsed.username === '' && parsed.password === '';
  } catch {
    return false;
  }
}
