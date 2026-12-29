import * as z from 'zod';
import type { ZodType } from 'zod';

import { isMailFolderId } from './is-mail-folder-id';
import type { MailFolderId } from './mail-folder-id';

/**
 * Checks a {@link MailFolderId}.
 */
export const mailFolderIdSchema: ZodType<MailFolderId> = z.custom<MailFolderId>(isMailFolderId, {
  message: 'Not a folder id.',
});
