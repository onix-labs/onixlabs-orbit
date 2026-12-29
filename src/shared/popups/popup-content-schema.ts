import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DialogButton } from './dialog-button';
import { DialogButtonRole } from './dialog-button-role';
import { DialogFieldKind } from './dialog-field-kind';
import { menuEntrySchema } from './menu-entry-schema';
import type { PopupContent } from './popup-content';
import { PopupKind } from './popup-kind';
import { suggestionSchema } from './suggestion-schema';

const sequence: z.ZodNumber = z.number().int().min(0);
const buttonSchema: ZodType<DialogButton> = z.strictObject({
  id: z.string().min(1).max(100),
  label: z.string().max(200),
  role: z.enum(DialogButtonRole),
});

/**
 * Checks a {@link PopupContent}.
 */
export const popupContentSchema: ZodType<PopupContent> = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal(PopupKind.Menu),
    sequence,
    label: z.string().max(200),
    entries: z.array(menuEntrySchema).max(200),
  }),
  z.strictObject({
    kind: z.literal(PopupKind.Dialog),
    sequence,
    title: z.string().max(500),
    message: z.string().max(4000).optional(),
    icon: z.string().max(64).optional(),
    fields: z
      .array(
        z.strictObject({
          id: z.string().min(1).max(100),
          kind: z.enum(DialogFieldKind),
          label: z.string().max(500),
          value: z.string().max(8192),
          required: z.boolean().optional(),
          options: z
            .array(z.strictObject({ value: z.string().max(200), label: z.string().max(500) }))
            .max(500)
            .optional(),
        }),
      )
      .max(20),
    buttons: z.array(buttonSchema).max(5),
  }),
  z.strictObject({
    kind: z.literal(PopupKind.Suggestions),
    sequence,
    suggestions: z.array(suggestionSchema).max(20),
    selectedIndex: z.number().int().min(-1).max(20),
    width: z.number().min(0).max(100_000),
  }),
  z.strictObject({
    kind: z.literal(PopupKind.Notice),
    sequence,
    title: z.string().max(500).optional(),
    message: z.string().max(4000),
    icon: z.string().max(64).optional(),
    buttons: z.array(buttonSchema).max(3),
  }),
  z.strictObject({
    kind: z.literal(PopupKind.Status),
    sequence,
    text: z.string().max(4000),
  }),
]);
