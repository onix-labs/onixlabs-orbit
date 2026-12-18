import type { IconCandidate } from './icon-candidate';
import type { IconDeclaration } from './icon-declaration';
import { parseIconSizes } from './parse-icon-sizes';
import { resolveIconAddress } from './resolve-icon-address';

/**
 * Checks one icon a site declares: its address (see {@link resolveIconAddress}), and that its type,
 * if it names one, is a picture's. An SVG (by type, or a `.svg` address) is sharp at any size;
 * `sizes="any"` alone is not enough, as sites write it on `favicon.ico` too.
 * @param declaration The icon.
 * @param base What a relative address is relative to.
 * @param siteUrl The docked page that named it.
 * @returns Returns the icon, or `undefined` when it is refused.
 */
export function toIconCandidate(
  declaration: IconDeclaration,
  base: string,
  siteUrl: string,
): IconCandidate | undefined {
  const url: string | undefined = resolveIconAddress(declaration.address, base, siteUrl);
  const type: string = (declaration.type ?? '').trim().toLowerCase();
  if (url === undefined || (type !== '' && !type.startsWith('image/'))) {
    return undefined;
  }
  return {
    url,
    sizes: parseIconSizes(declaration.sizes),
    isScalable: type === 'image/svg+xml' || new URL(url).pathname.toLowerCase().endsWith('.svg'),
    isMaskable: declaration.isMaskable,
  };
}
