import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalDavServerSettings } from './caldav-server-settings';
import { normalizeCalDavAddress } from './normalize-caldav-address';

/** An `https:` or `http:` origin, as `URL.origin` writes it. */
const origin: ZodType<string> = z
  .string()
  .max(2048)
  .refine(
    (value: string): boolean => URL.canParse(value) && new URL(value).origin === value && value.startsWith('http'),
    'Not an origin.',
  );

/**
 * Checks {@link CalDavServerSettings}.
 */
export const calDavServerSettingsSchema: ZodType<CalDavServerSettings> = z.strictObject({
  url: z
    .string()
    .max(2048)
    .refine((value: string): boolean => normalizeCalDavAddress(value) === value, 'Not a calendar server address.'),
  username: z.string().min(1).max(320),
  allowsUnencrypted: z.boolean(),
  trustedOrigins: z.array(origin).max(8),
});
