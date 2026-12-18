import type { DeclaredIcons } from './declared-icons';
import type { IconCandidate } from './icon-candidate';

/**
 * The size the dock wants at least: its button is about 24 points, 48 pixels on a Retina screen,
 * and twice that leaves room for the screen's scaling to stay sharp.
 */
export const wantedIconSize: number = 96;

/** How many of a site's own icons are tried before its favicon, so a broken site costs little. */
const maximumTries: number = 4;

// Better tiers first: ordinary icons at the wanted size, SVGs, maskable icons, then smaller ones.
const largeTier: number = 0;
const scalableTier: number = 1;
const maskableTier: number = 2;
const smallTier: number = 3;

interface Ranked {
  readonly url: string;
  readonly tier: number;
  /** Lower goes first within a tier. */
  readonly order: number;
}

/**
 * Chooses which of a site's icons a docked app shows, best first, so a download that fails falls
 * back to the next. Best is the smallest ordinary icon of at least {@link wantedIconSize} pixels (an
 * icon offered in several sizes counts by its best one), then an SVG, then a `maskable` manifest
 * icon, then smaller icons, largest first. When the site names nothing that large and no
 * `apple-touch-icon` at all, `/apple-touch-icon.png` at its root (180 pixels, where it exists) is
 * tried first, as many sites keep one there unannounced. The page's favicon comes last, as before.
 * @param declared The icons the page and its manifest name.
 * @param faviconUrl The icon the page shows in a tab, if any.
 * @returns Returns the addresses to try, in order, each once.
 */
export function chooseDockIcons(declared: DeclaredIcons, faviconUrl: string | undefined): ReadonlyArray<string> {
  const ranked: ReadonlyArray<Ranked> = declared.candidates
    .map((candidate: IconCandidate): Ranked | undefined => rank(candidate))
    .filter((candidate: Ranked | undefined): candidate is Ranked => candidate !== undefined)
    .sort((a: Ranked, b: Ranked): number => a.tier - b.tier || a.order - b.order);
  const urls: Array<string> = ranked.map((candidate: Ranked): string => candidate.url);
  const hasLarge: boolean = ranked.some((candidate: Ranked): boolean => candidate.tier < smallTier);
  if (!hasLarge && !declared.hasAppleTouchIcon && URL.canParse(declared.pageUrl)) {
    const page: URL = new URL(declared.pageUrl);
    if (page.protocol === 'https:') {
      urls.unshift(new URL('/apple-touch-icon.png', page.origin).href);
    }
  }
  const tries: Array<string> = [...new Set<string>(urls)].slice(0, maximumTries);
  if (faviconUrl !== undefined && !tries.includes(faviconUrl)) {
    tries.push(faviconUrl);
  }
  return tries;
}

function rank(candidate: IconCandidate): Ranked | undefined {
  const large: ReadonlyArray<number> = candidate.sizes.filter((size: number): boolean => size >= wantedIconSize);
  if (large.length > 0) {
    return { url: candidate.url, tier: candidate.isMaskable ? maskableTier : largeTier, order: Math.min(...large) };
  }
  if (candidate.isScalable) {
    // After a maskable icon of a known size, as a picture made at a size is drawn with care for it.
    return {
      url: candidate.url,
      tier: candidate.isMaskable ? maskableTier : scalableTier,
      order: Number.MAX_SAFE_INTEGER,
    };
  }
  if (candidate.isMaskable || candidate.sizes.length === 0) {
    return undefined;
  }
  return { url: candidate.url, tier: smallTier, order: -Math.max(...candidate.sizes) };
}
