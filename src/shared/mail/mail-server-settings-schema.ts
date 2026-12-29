import * as z from 'zod';
import type { ZodType } from 'zod';

import { ConnectionSecurity } from './connection-security';
import type { MailServerSettings } from './mail-server-settings';
import type { ServerEndpoint } from './server-endpoint';

/** A host name or address: letters, digits, dots, dashes and colons, nothing a URL could hide behind. */
const host: ZodType<string> = z
  .string()
  .trim()
  .min(1)
  .max(253)
  .regex(/^[A-Za-z0-9.:[\]-]+$/);

const endpoint: ZodType<ServerEndpoint> = z.strictObject({
  host,
  port: z.int().min(1).max(65_535),
  security: z.enum(ConnectionSecurity),
});

/**
 * Checks {@link MailServerSettings}.
 */
export const mailServerSettingsSchema: ZodType<MailServerSettings> = z.strictObject({
  imap: endpoint,
  smtp: endpoint,
  imapUsername: z.string().min(1).max(320),
  smtpUsername: z.string().min(1).max(320),
  allowsUnencrypted: z.boolean(),
});
