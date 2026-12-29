import * as z from 'zod';
import type { ZodType } from 'zod';

import { releaseVersionPattern } from './release-version-pattern';
import type { UpdateFeed } from './update-feed';

/**
 * Checks an {@link UpdateFeed}. Each release publishes a feed of its own, so it lists one version.
 */
export const updateFeedSchema: ZodType<UpdateFeed> = z.object({
  currentRelease: z.string().regex(releaseVersionPattern),
  releases: z
    .array(
      z.object({
        version: z.string().regex(releaseVersionPattern),
        updateTo: z.object({ version: z.string().regex(releaseVersionPattern), url: z.url().max(500) }),
      }),
    )
    .length(1),
});
