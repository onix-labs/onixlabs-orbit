import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAcceptableArtworkUrl } from './is-acceptable-artwork-url';
import { maxMediaTextLength } from './media-text-limits';
import type { PageMediaSession } from './page-media-session';

// A page's text, cut to length: a long title is the page's business, not a reason to drop the rest.
// Text far beyond any title is refused outright.
const mediaText: ZodType<string> = z
  .string()
  .max(maxMediaTextLength * 50)
  .transform((text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, maxMediaTextLength));

/**
 * Checks a {@link PageMediaSession} a page's preload sent. The page wrote it, so text is cut to
 * length and artwork Orbit won't show becomes `undefined`; anything of the wrong shape is refused.
 */
export const pageMediaSessionSchema: ZodType<PageMediaSession> = z.strictObject({
  title: mediaText,
  artist: mediaText,
  album: mediaText,
  artworkUrl: z
    .string()
    .max(1_000_000)
    .optional()
    .transform((url: string | undefined): string | undefined =>
      url !== undefined && isAcceptableArtworkUrl(url) ? url : undefined,
    ),
  canPlay: z.boolean(),
  canPause: z.boolean(),
  canGoNext: z.boolean(),
  canGoPrevious: z.boolean(),
});
