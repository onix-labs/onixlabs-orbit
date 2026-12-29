import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PopupChoice } from './popup-choice';
import { PopupChoiceKind } from './popup-choice-kind';

/**
 * Checks a {@link PopupChoice}.
 */
export const popupChoiceSchema: ZodType<PopupChoice> = z.strictObject({
  sequence: z.number().int().min(0),
  kind: z.enum(PopupChoiceKind),
  itemId: z.string().max(200).optional(),
  result: z
    .strictObject({
      buttonId: z.string().max(100),
      values: z.record(z.string().max(100), z.string().max(8192)),
    })
    .optional(),
});
