import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailFolder } from './mail-folder';
import { mailFolderSchema } from './mail-folder-schema';

/**
 * Checks a list of {@link MailFolder}s.
 */
export const mailFoldersSchema: ZodType<ReadonlyArray<MailFolder>> = z.array(mailFolderSchema).max(5000);
