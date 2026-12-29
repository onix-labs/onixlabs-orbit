import * as z from 'zod';

import type { DeclaredIcons } from './declared-icons';
import type { IconCandidate } from './icon-candidate';
import { resolveIconAddress } from './resolve-icon-address';
import { toIconCandidate } from './to-icon-candidate';

/** As many as {@link readIconLinksScript} sends; a page that names more is not read further. */
export const maximumIconLinks: number = 32;

// The page's answer is the page's own text, so every part of it is checked and bounded here, again.
const pageIconsSchema: z.ZodType<PageIcons> = z.object({
  url: z.string().max(4096),
  links: z
    .array(
      z.object({
        rel: z.string().max(200),
        href: z.string().max(4096),
        sizes: z.string().max(400),
        type: z.string().max(200),
      }),
    )
    .max(maximumIconLinks),
});

interface PageIcons {
  readonly url: string;
  readonly links: ReadonlyArray<{
    readonly rel: string;
    readonly href: string;
    readonly sizes: string;
    readonly type: string;
  }>;
}

/** Apple's own size for its touch icon, which such a link without `sizes` is taken to be. */
const appleTouchSize: number = 180;

/**
 * Reads the icons a docked app's page names, from what {@link readIconLinksScript} answered: each
 * `icon`, `apple-touch-icon` and `apple-touch-icon-precomposed` link, and the first `manifest`.
 * Safari's `mask-icon` is one colour, so it is not an icon here. Addresses are checked as
 * {@link resolveIconAddress} says; an `apple-touch-icon` that names no size is taken as Apple's
 * 180 pixels, and an ordinary icon that names none is left to the page's favicon.
 * @param answer What the page answered.
 * @returns Returns the icons, or `undefined` when the answer is not one.
 */
export function parsePageIcons(answer: unknown): DeclaredIcons | undefined {
  const parsed: z.ZodSafeParseResult<PageIcons> = pageIconsSchema.safeParse(answer);
  if (!parsed.success || !URL.canParse(parsed.data.url)) {
    return undefined;
  }
  const pageUrl: string = parsed.data.url;
  const candidates: Array<IconCandidate> = [];
  let manifestUrl: string | undefined = undefined;
  let hasAppleTouchIcon: boolean = false;
  for (const link of parsed.data.links) {
    const rels: ReadonlyArray<string> = link.rel.toLowerCase().trim().split(/\s+/);
    if (rels.includes('manifest')) {
      manifestUrl ??= resolveIconAddress(link.href, pageUrl, pageUrl);
      continue;
    }
    const isAppleTouch: boolean = rels.includes('apple-touch-icon') || rels.includes('apple-touch-icon-precomposed');
    if (!isAppleTouch && !rels.includes('icon')) {
      continue;
    }
    hasAppleTouchIcon ||= isAppleTouch;
    const candidate: IconCandidate | undefined = toIconCandidate(
      { address: link.href, sizes: link.sizes, type: link.type, isMaskable: false },
      pageUrl,
      pageUrl,
    );
    if (candidate === undefined) {
      continue;
    }
    if (candidate.sizes.length > 0 || candidate.isScalable) {
      candidates.push(candidate);
    } else if (isAppleTouch) {
      candidates.push({ ...candidate, sizes: [appleTouchSize] });
    }
  }
  return { pageUrl, candidates, manifestUrl, hasAppleTouchIcon };
}
