import { maximumIconLinks } from './parse-page-icons';

/**
 * The world, apart from the page's own (0) and the preload's (Electron's 999), that
 * {@link readIconLinksScript} runs in. Nothing else in Orbit uses it.
 */
export const iconLinksWorldId: number = 1077;

/**
 * Reads the icon and manifest links in a docked app's page, run in a world of its own so the page's
 * scripts can neither see it nor change what it calls (the DOM it reads is still the page's, so its
 * answer is checked by {@link parsePageIcons}). It only reads, and sends at most
 * {@link maximumIconLinks} links, each part cut short. `href` is the address the browser resolved.
 * Nothing from the page or anywhere else is put into this code.
 */
export const readIconLinksScript: string = `(() => {
  const wanted = /(^|\\s)(icon|apple-touch-icon|apple-touch-icon-precomposed|manifest)(\\s|$)/i;
  const links = [];
  for (const link of document.querySelectorAll('link[rel][href]')) {
    if (links.length >= ${String(maximumIconLinks)}) {
      break;
    }
    const rel = String(link.getAttribute('rel') ?? '');
    if (rel.length > 200 || !wanted.test(rel)) {
      continue;
    }
    links.push({
      rel,
      href: String(link.href).slice(0, 4096),
      sizes: String(link.getAttribute('sizes') ?? '').slice(0, 400),
      type: String(link.getAttribute('type') ?? '').slice(0, 200),
    });
  }
  return { url: String(document.URL).slice(0, 4096), links };
})()`;
