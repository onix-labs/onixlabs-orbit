import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphFolderPageDto } from './graph-folder-page-dto';

/**
 * Checks a {@link GraphFolderPageDto}.
 */
export const graphFolderPageSchema: ZodType<GraphFolderPageDto> = z.object({
  value: z.array(
    z.object({
      id: z.string().min(1),
      displayName: z.string().nullish(),
      unreadItemCount: z.number().nullish(),
      totalItemCount: z.number().nullish(),
      childFolderCount: z.number().nullish(),
    }),
  ),
  '@odata.nextLink': z.string().optional(),
});
