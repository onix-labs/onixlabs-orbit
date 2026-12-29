import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ChatFile } from './chat-file';
import { ChatFileKind } from './chat-file-kind';
import { chatFileLimits } from './chat-file-limits';

const base64: RegExp = /^[A-Za-z0-9+/]*={0,2}$/;
const longestImage: number = Math.ceil(chatFileLimits.imageBytes / 3) * 4;

/**
 * Checks a file a window adds to a question: a picture of a type the services take, in base64 and
 * within the size limit, or text within its length limit.
 */
export const questionFileSchema: ZodType<ChatFile> = z
  .strictObject({
    kind: z.enum(ChatFileKind),
    name: z.string().trim().min(1).max(chatFileLimits.nameLength),
    mediaType: z.string().max(200),
    content: z.string().max(Math.max(longestImage, chatFileLimits.textLength)),
  })
  .superRefine((file: ChatFile, context: z.core.$RefinementCtx<ChatFile>): void => {
    if (file.kind === ChatFileKind.Text) {
      if (file.content.length > chatFileLimits.textLength) {
        context.addIssue({ code: 'custom', message: 'The text file is too long.' });
      }
      return;
    }
    if (!chatFileLimits.imageMediaTypes.includes(file.mediaType)) {
      context.addIssue({ code: 'custom', message: 'Not a picture type the services take.' });
    }
    if (file.content.length === 0 || file.content.length > longestImage || !base64.test(file.content)) {
      context.addIssue({ code: 'custom', message: 'The picture is too large, or not in base64.' });
    }
  });
