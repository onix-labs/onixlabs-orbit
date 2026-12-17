import { describe, expect, it } from 'vitest';

import type { ChatFile } from './chat-file';
import { ChatFileKind } from './chat-file-kind';
import { chatFileLimits } from './chat-file-limits';
import { questionFileSchema } from './question-file-schema';

function file(kind: ChatFileKind, mediaType: string, content: string): ChatFile {
  return { kind, name: 'thing', mediaType, content };
}

describe('questionFileSchema', (): void => {
  it('takes a small picture in base64 and a text file', (): void => {
    expect(questionFileSchema.safeParse(file(ChatFileKind.Image, 'image/png', 'iVBORw0KGgo=')).success).toBe(true);
    expect(questionFileSchema.safeParse(file(ChatFileKind.Text, 'text/markdown', '# Notes')).success).toBe(true);
  });

  it('refuses a picture of a type the services do not take, or not in base64', (): void => {
    expect(questionFileSchema.safeParse(file(ChatFileKind.Image, 'image/tiff', 'AAAA')).success).toBe(false);
    expect(questionFileSchema.safeParse(file(ChatFileKind.Image, 'image/png', 'not base64!')).success).toBe(false);
    expect(questionFileSchema.safeParse(file(ChatFileKind.Image, 'image/png', '')).success).toBe(false);
  });

  it('refuses a picture over the size limit and text over the length limit', (): void => {
    const big: string = 'A'.repeat(Math.ceil(chatFileLimits.imageBytes / 3) * 4 + 4);
    expect(questionFileSchema.safeParse(file(ChatFileKind.Image, 'image/png', big)).success).toBe(false);
    const long: string = 'a'.repeat(chatFileLimits.textLength + 1);
    expect(questionFileSchema.safeParse(file(ChatFileKind.Text, 'text/plain', long)).success).toBe(false);
  });
});
