/** Large enough for a 256-pixel PNG, as kept icons allow; anything bigger is not an icon. */
const maximumDataLength: number = 400_000;

// Picture types only: an <img> never runs a picture's scripts, SVG's included.
const dataIcon: RegExp = /^data:image\/(?:png|jpeg|gif|webp|avif|x-icon|vnd\.microsoft\.icon|svg\+xml)[;,]/i;

/**
 * Chooses which of the icons a page names the tab shows: the first that is an `https:` address or
 * a picture embedded in the page (a `data:` image no larger than an icon needs).
 *
 * Plain `http:` icons are refused on purpose. The tab strip draws the icon in Orbit's own window,
 * whose content security policy allows only `https:` and `data:` pictures; letting `http:` in would
 * let anyone on the network watch or swap a picture inside Orbit's own screens, for the sake of an
 * icon. A site that offers only an `http:` icon shows the blank one.
 * @param favicons The icons, as the page lists them.
 * @returns Returns the icon to show, or `undefined` for none.
 */
export function chooseFavicon(favicons: ReadonlyArray<string>): string | undefined {
  return favicons.find(
    (icon: string): boolean => icon.startsWith('https:') || (icon.length <= maximumDataLength && dataIcon.test(icon)),
  );
}
